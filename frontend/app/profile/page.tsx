"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { getMe, updateMe, uploadAvatar } from "../../lib/users";
import type { User } from "../../types/auth";
import { requireAuth } from "../../lib/requireAuth";
import { useLanguage } from "../../contexts/LanguageContext";

const VIET_BANKS = [
  { id: "970436", name: "Vietcombank (VCB)" },
  { id: "970418", name: "BIDV" },
  { id: "970405", name: "Agribank" },
  { id: "970407", name: "Techcombank (TCB)" },
  { id: "970422", name: "MB Bank" },
  { id: "970416", name: "ACB" },
  { id: "970432", name: "VPBank" },
  { id: "970423", name: "TPBank" },
  { id: "970403", name: "Sacombank (STB)" },
  { id: "970415", name: "VietinBank (CTG)" },
  { id: "970443", name: "SHB" },
  { id: "970426", name: "MSB" },
  { id: "970448", name: "OCB" },
  { id: "970437", name: "HDBank" },
  { id: "970441", name: "VIB" },
  { id: "970440", name: "SeABank" },
];

function AvatarDisplay({
  user,
  uploading,
  onUpload,
}: {
  user: User;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const initials =
    (user.fullName ?? "")
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

  return (
    <div className="relative group shrink-0">
      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        className="block cursor-pointer focus:outline-none"
        title="Đổi ảnh đại diện"
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow"
          />
        ) : (
          <div className="h-24 w-24 flex items-center justify-center rounded-full bg-blue-100 text-3xl font-bold text-blue-700 ring-4 ring-white shadow">
            {initials}
          </div>
        )}

        <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {uploading ? (
            <svg className="h-6 w-6 animate-spin text-white" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          )}
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-3 py-2 border-b border-gray-100 last:border-0">
      <dt className="w-36 shrink-0 text-sm font-medium text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-800">
        {value || <span className="italic text-gray-400">Chưa cập nhật</span>}
      </dd>
    </div>
  );
}

function formatDate(d?: string | null) {
  if (!d) return null;
  try {
    return new Date(d).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return d;
  }
}

export default function ProfilePage() {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    dateOfBirth: "",
    hometown: "",
    cccd: "",
    bankId: "",
    bankAccountNumber: "",
    bankAccountName: "",
    momoPhone: "",
  });
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    if (!requireAuth()) return;
    getMe()
      .then((u) => {
        setUser(u);
        resetForm(u);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Không tải được hồ sơ"))
      .finally(() => setLoading(false));
  }, []);

  function resetForm(u: User) {
    setForm({
      fullName: u.fullName ?? "",
      phone: u.phone ?? "",
      dateOfBirth: u.dateOfBirth ?? "",
      hometown: u.hometown ?? "",
      cccd: u.cccd ?? "",
      bankId: u.bankId ?? "",
      bankAccountNumber: u.bankAccountNumber ?? "",
      bankAccountName: u.bankAccountName ?? "",
      momoPhone: u.momoPhone ?? "",
    });
  }

  function startEdit() {
    setSaveError("");
    setSaveSuccess(false);
    setEditing(true);
  }

  function cancelEdit() {
    if (user) resetForm(user);
    setSaveError("");
    setEditing(false);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaveError("");
    setSaveLoading(true);
    try {
      const updated = await updateMe({
        fullName: form.fullName.trim() || undefined,
        phone: form.phone.trim() || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        hometown: form.hometown.trim() || undefined,
        cccd: form.cccd.trim() || undefined,
        bankId: form.bankId.trim() || undefined,
        bankAccountNumber: form.bankAccountNumber.trim() || undefined,
        bankAccountName: form.bankAccountName.trim() || undefined,
        momoPhone: form.momoPhone.trim() || undefined,
      });
      setUser(updated);
      resetForm(updated);
      localStorage.setItem(
        "user",
        JSON.stringify({ ...JSON.parse(localStorage.getItem("user") ?? "{}"), ...updated }),
      );
      setSaveSuccess(true);
      setEditing(false);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Lưu thất bại");
    } finally {
      setSaveLoading(false);
    }
  }

  async function handleAvatarUpload(file: File) {
    setAvatarError("");
    setAvatarUploading(true);
    try {
      const updated = await uploadAvatar(file);
      setUser(updated);
      localStorage.setItem(
        "user",
        JSON.stringify({ ...JSON.parse(localStorage.getItem("user") ?? "{}"), ...updated }),
      );
    } catch (e) {
      setAvatarError(e instanceof Error ? e.message : "Tải ảnh thất bại");
    } finally {
      setAvatarUploading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow">
          <div className="flex items-center gap-5">
            <div className="h-24 w-24 animate-pulse rounded-full bg-gray-200" />
            <div className="space-y-2">
              <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-56 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
          <div className="mt-8 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (error || !user) {
    return <div className="p-8 text-red-600">{error || "Không tải được hồ sơ."}</div>;
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-2xl space-y-6">

        {/* Profile card */}
        <div className="rounded-2xl bg-white p-8 shadow">
          <div className="flex items-center gap-6">
            <AvatarDisplay
              user={user}
              uploading={avatarUploading}
              onUpload={handleAvatarUpload}
            />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 truncate">{user.fullName || "—"}</h1>
              <p className="mt-1 text-gray-500 text-sm truncate">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    user.role === "ADMIN"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {user.role === "ADMIN" ? t.profile.admin : t.profile.user}
                </span>
                {user.createdAt && (
                  <span className="text-xs text-gray-400">
                    {t.profile.memberSince}{" "}
                    {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                      year: "numeric",
                      month: "long",
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {avatarError && (
            <p className="mt-3 text-sm text-red-600">{avatarError}</p>
          )}
          {avatarUploading && (
            <p className="mt-3 text-sm text-blue-600">{t.profile.uploadingImage}…</p>
          )}

          {!editing && (
            <>
              <dl className="mt-6">
                <InfoRow label={t.profile.phone} value={user.phone} />
                <InfoRow label={t.profile.birthDate} value={formatDate(user.dateOfBirth)} />
                <InfoRow label={t.profile.hometown} value={user.hometown} />
                <InfoRow label={t.profile.idCard} value={user.cccd} />
              </dl>

              {/* Payment info display */}
              {(user.bankId || user.momoPhone) && (
                <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-blue-800">{t.profile.paymentInfo}</h3>
                  <dl>
                    {user.bankId && (
                      <>
                        <InfoRow
                          label={t.profile.bank}
                          value={VIET_BANKS.find((b) => b.id === user.bankId)?.name ?? user.bankId}
                        />
                        <InfoRow label={t.profile.accountNumber} value={user.bankAccountNumber} />
                        <InfoRow label={t.profile.accountHolder} value={user.bankAccountName} />
                      </>
                    )}
                    {user.momoPhone && (
                      <InfoRow label={t.profile.momoNumber} value={user.momoPhone} />
                    )}
                  </dl>
                </div>
              )}

              {saveSuccess && (
                <p className="mt-4 text-sm text-green-600">✓ {t.profile.updateSuccess}</p>
              )}

              <button
                onClick={startEdit}
                className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {t.profile.editProfile}
              </button>
            </>
          )}
        </div>

        {/* Edit form */}
        {editing && (
          <div className="rounded-2xl bg-white p-8 shadow">
            <h2 className="mb-6 text-xl font-bold text-gray-800">{t.profile.editProfile}</h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.auth.fullName} <span className="text-red-500">*</span>
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.profile.phone}
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="vd. 0901234567"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div>
<label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.profile.birthDate}
                </label>
                <input
                  type="date"
                  className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.profile.hometown}
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="vd. Hà Nội"
                  value={form.hometown}
                  onChange={(e) => setForm((p) => ({ ...p, hometown: e.target.value }))}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.profile.idCard}
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="vd. 012345678901"
                  value={form.cccd}
                  onChange={(e) => setForm((p) => ({ ...p, cccd: e.target.value }))}
                />
              </div>

              {/* Payment info fields */}
              <div className="pt-2">
                <h3 className="mb-4 text-sm font-semibold text-gray-700 border-t pt-4">
                  {t.profile.paymentInfo} ({t.profile.seller})
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t.profile.bank}
                    </label>
                    <select
                      className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.bankId}
                      onChange={(e) => setForm((p) => ({ ...p, bankId: e.target.value }))}
                    >
                      <option value="">-- Chọn ngân hàng --</option>
                      {VIET_BANKS.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t.profile.accountNumber}
                    </label>
                    <input
                      className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="vd. 1234567890"
                      value={form.bankAccountNumber}
                      onChange={(e) => setForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t.profile.accountHolder}
                    </label>
                    <input
                      className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="vd. NGUYEN VAN A"
                      value={form.bankAccountName}
                      onChange={(e) => setForm((p) => ({ ...p, bankAccountName: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t.profile.momoNumber}
                    </label>
                    <input
                      className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="vd. 0901234567"
                      value={form.momoPhone}
                      onChange={(e) => setForm((p) => ({ ...p, momoPhone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {saveError && (
                <p className="text-sm text-red-600">{saveError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saveLoading ? t.common.loading : t.profile.updateProfile}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </main>
  );
}
