"use client";

import { useEffect, useState } from "react";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../../lib/categories";
import type { Category } from "../../../types/product";
import { requireAdmin } from "../../../lib/requireAuth";
import { SkeletonTableRows } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";

const CATEGORY_TYPES = [
  "laptop",
  "phone",
  "tablet",
  "desktop",
  "component",
  "accessory",
  "other",
];

function toSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newType, setNewType] = useState("laptop");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editType, setEditType] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    if (!requireAdmin()) return;
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      setError("");
      setLoading(true);
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  function handleNewNameChange(value: string) {
    setNewName(value);
    setNewSlug(toSlug(value));
  }

  async function handleCreate() {
    if (!newName.trim() || !newSlug.trim()) return;
    setCreateError("");
    setCreateLoading(true);
    try {
      const created = await createCategory({
        name: newName.trim(),
        slug: newSlug.trim(),
        type: newType,
      });
      setCategories((prev) => [...prev, created]);
      setNewName("");
      setNewSlug("");
      setNewType("laptop");
      setShowCreate(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreateLoading(false);
    }
  }

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditSlug(cat.slug);
    setEditType(cat.type);
    setEditError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError("");
  }

  async function handleUpdate() {
    if (!editingId || !editName.trim()) return;
    setEditError("");
    setEditLoading(true);
    try {
      const updated = await updateCategory(editingId, {
        name: editName.trim(),
        slug: editSlug.trim(),
        type: editType,
      });
      setCategories((prev) =>
        prev.map((c) => (c.id === editingId ? updated : c)),
      );
      setEditingId(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleDelete(cat: Category) {
    if (!window.confirm(`Delete category "${cat.name}"? This cannot be undone.`))
      return;
    try {
      await deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-5xl">
          <div className="h-9 w-48 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 h-16 animate-pulse rounded-xl bg-white shadow" />
          <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  {["Name", "Slug", "Type", "Actions"].map((h) => (
                    <th key={h} className="p-4 text-sm font-semibold text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <SkeletonTableRows rows={6} cellWidths={["w-1/2", "w-2/3", "w-1/4", "w-1/3"]} />
              </tbody>
            </table>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-5xl">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Categories</h1>
            <p className="mt-1 text-gray-500">
              Manage product categories. Changes affect create/edit product forms.
            </p>
          </div>

          <button
            onClick={() => {
              setShowCreate((v) => !v);
              setCreateError("");
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
          >
            {showCreate ? "Cancel" : "+ New Category"}
          </button>
        </div>

        {/* PAGE ERROR */}
        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">{error}</div>
        )}

        {/* CREATE FORM */}
        {showCreate && (
          <div className="mt-6 rounded-xl bg-white p-6 shadow">
            <h2 className="mb-4 text-lg font-semibold">New Category</h2>

            {createError && (
              <p className="mb-3 text-sm text-red-600">{createError}</p>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  placeholder="e.g. Laptop"
                  value={newName}
                  onChange={(e) => handleNewNameChange(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Slug <span className="text-red-500">*</span>
                </label>
                <input
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  placeholder="e.g. laptop"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Type <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                >
                  {CATEGORY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                disabled={createLoading || !newName.trim()}
                onClick={handleCreate}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {createLoading ? "Creating..." : "Create Category"}
              </button>

              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* TABLE */}
        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
          {categories.length === 0 ? (
            <EmptyState
              icon="🏷️"
              title="Chưa có danh mục nào"
              description="Tạo danh mục đầu tiên bằng form phía trên."
            />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Slug</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {categories.map((cat) =>
                  editingId === cat.id ? (
                    // EDIT ROW
                    <tr key={cat.id} className="bg-blue-50">
                      <td className="px-4 py-3">
                        <input
                          className="w-full rounded-lg border px-3 py-2 text-sm"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          autoFocus
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          className="w-full rounded-lg border px-3 py-2 text-sm"
                          value={editSlug}
                          onChange={(e) => setEditSlug(e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="w-full rounded-lg border px-3 py-2 text-sm"
                          value={editType}
                          onChange={(e) => setEditType(e.target.value)}
                        >
                          {CATEGORY_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                          {!CATEGORY_TYPES.includes(editType) && (
                            <option value={editType}>{editType}</option>
                          )}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-end gap-1">
                          {editError && (
                            <p className="text-xs text-red-500">{editError}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              disabled={editLoading || !editName.trim()}
                              onClick={handleUpdate}
                              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                              {editLoading ? "Saving..." : "Save"}
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    // DISPLAY ROW
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {cat.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-gray-500">
                        {cat.slug}
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                          {cat.type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => startEdit(cat)}
                            className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(cat)}
                            className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-4 text-center text-sm text-gray-400">
          {categories.length} {categories.length === 1 ? "category" : "categories"} total
        </p>
      </div>
    </main>
  );
}
