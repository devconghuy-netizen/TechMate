"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyProducts, deleteProduct } from "../../../lib/products";
import type { Product, ProductListResponse } from "../../../types/product";
import { requireAuth } from "../../../lib/requireAuth";
import { SkeletonProductGrid } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";

function getStatusClass(status?: string) {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "hidden") return "bg-gray-200 text-gray-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  if (status === "sold") return "bg-blue-100 text-blue-700";
  return "bg-gray-100 text-gray-600";
}

export default function MyProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<ProductListResponse["meta"] | null>(null);

  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function handleDelete(p: Product) {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    setDeletingId(p.id);
    try {
      await deleteProduct(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  async function fetchData(currentPage = page) {
    try {
      setError("");
      setLoading(true);

      const res = await getMyProducts(`?page=${currentPage}&limit=10`);

      setProducts(res.data);
      setMeta(res.meta);
    } catch (err) {
      setProducts([]);
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!requireAuth()) return;
    fetchData(page);
  }, [page]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-9 w-48 animate-pulse rounded bg-gray-300" />
          <div className="mt-6">
            <SkeletonProductGrid count={6} />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Products</h1>
            <p className="mt-1 text-gray-500">
              View your pending, active, hidden, rejected, and sold products.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-white px-4 py-2 font-semibold text-gray-700 shadow hover:bg-gray-50"
            >
              All Products
            </Link>

            <Link
              href="/products/create"
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              + Create Product
            </Link>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}. Please login again.
          </div>
        )}

        {/* EMPTY */}
        {!error && products.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon="📦"
              title="Bạn chưa có sản phẩm nào"
              description="Hãy đăng sản phẩm đầu tiên của bạn lên TechMate."
              action={{ label: "+ Đăng sản phẩm", href: "/products/create" }}
            />
          </div>
        ) : (
          <>
            {/* GRID */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <div key={p.id} className="rounded-xl bg-white shadow transition hover:-translate-y-1 hover:shadow-lg">
                  <Link href={`/products/${p.id}`} className="block p-4">
                    {p.images?.[0]?.imageUrl ? (
                      <img
                        src={p.images[0].imageUrl}
                        alt={p.title}
                        className="h-48 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-48 w-full items-center justify-center rounded-lg bg-gray-200 text-gray-400">
                        No image
                      </div>
                    )}

                    <div className="mt-4 flex items-start justify-between gap-3">
                      <h2 className="text-lg font-semibold">{p.title}</h2>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                          p.status,
                        )}`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <p className="mt-1 text-gray-500">{p.brand}</p>

                    <p className="mt-2 font-bold text-blue-600">
                      {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                    </p>

                    <p className="text-sm text-gray-400">{p.condition}</p>
                  </Link>

                  <div className="flex gap-2 border-t px-4 py-3">
                    <Link
                      href={`/products/${p.id}/edit`}
                      className="flex-1 rounded-lg bg-gray-100 px-4 py-2 text-center text-sm font-semibold text-gray-700 hover:bg-gray-200"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(p)}
                      disabled={deletingId === p.id}
                      className="flex-1 rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                    >
                      {deletingId === p.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* PAGINATION */}
            {meta && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
                >
                  Previous
                </button>

                <span className="font-semibold">
                  Page {meta.page} / {meta.totalPages}
                </span>

                <button
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}