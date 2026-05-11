"use client";

import { FormEvent, useEffect, useState } from "react";
import { getMe, updateMe } from "../../lib/users";
import type { User } from "../../types/auth";
import { requireAuth } from "../../lib/requireAuth";
import { EmptyState } from "../../components/EmptyState";

function Avatar({ user, size }: { user: User; size: "lg" | "xl" }) {
  const dim = size === "xl" ? "h-24 w-24 text-3xl" : "h-16 w-16 text-xl";
  const initials = (user.fullName ?? "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.fullName}
        className={`${dim} rounded-full object-cover ring-4 ring-white shadow`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 ring-4 ring-white shadow`}
    >
      {initials}
    </div>
  );
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "" });
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!requireAuth()) return;
    getMe()
      .then((u) => {
        setUser(u);
        setForm({
          fullName: u.fullName ?? "",
          phone: u.phone ?? "",
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  function startEdit() {
    setSaveError("");
    setSaveSuccess(false);
    setEditing(true);
  }

  function cancelEdit() {
    if (!user) return;
    setForm({ fullName: user.fullName ?? "", phone: user.phone ?? "" });
    setSaveError("");
    setEditing(false);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaveError("");
    setSaveSuccess(false);
    setSaveLoading(true);
    try {
      await updateMe({
        fullName: form.fullName.trim() || undefined,
        phone: form.phone.trim() || undefined,
      });
      const fresh = await getMe();
      setUser(fresh);
      setForm({ fullName: fresh.fullName ?? "", phone: fresh.phone ?? "" });
      localStorage.setItem(
        "user",
        JSON.stringify({ ...JSON.parse(localStorage.getItem("user") ?? "{}"), ...fresh }),
      );
      setSaveSuccess(true);
      setEditing(false);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaveLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl bg-white p-8 shadow">
            <div className="flex items-center gap-5">
              <div className="h-24 w-24 animate-pulse rounded-full bg-gray-200" />
              <div className="space-y-2">
                <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-56 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
            <div className="mt-8 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1">
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                  <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !user) {
    return (
      <div className="p-8 text-red-600">{error || "Could not load profile."}</div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-2xl space-y-6">

        {/* ── Profile card ─────────────────────────────────────────────────── */}
        <div className="rounded-2xl bg-white p-8 shadow">
          <div className="flex items-center gap-6">
            {user.fullName ? (
              <Avatar user={user} size="xl" />
            ) : (
              <div className="h-24 w-24 rounded-full bg-gray-200 ring-4 ring-white shadow" />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user.fullName ?? "—"}</h1>
              <p className="mt-1 text-gray-500">{user.email ?? "—"}</p>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    user.role === "ADMIN"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {user.role ?? "USER"}
                </span>
                {user.createdAt && (
                  <span className="text-xs text-gray-400">
                    Member since{" "}
                    {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                      year: "numeric",
                      month: "long",
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Info rows */}
          {!editing && (
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex gap-3">
                <dt className="w-24 font-medium text-gray-500">Phone</dt>
                <dd className="text-gray-800">{user.phone || <span className="text-gray-400 italic">Not set</span>}</dd>
              </div>
            </dl>
          )}

          {saveSuccess && !editing && (
            <p className="mt-4 text-sm text-green-600">✓ Profile updated successfully.</p>
          )}

          {!editing && (
            <button
              onClick={startEdit}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Edit Profile
            </button>
          )}
        </div>

        {/* ── Edit form ────────────────────────────────────────────────────── */}
        {editing && (
          <div className="rounded-2xl bg-white p-8 shadow">
            <h2 className="mb-5 text-xl font-bold text-gray-800">Edit Profile</h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Phone
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                  placeholder="e.g. 0901234567"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>

              {saveError && (
                <p className="text-sm text-red-600">{saveError}</p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  disabled={saveLoading}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saveLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </main>
  );
}
