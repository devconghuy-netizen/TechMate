"use client";

import { useEffect, useState } from "react";
import {
  approveProduct,
  getAdminProducts,
  hideProduct,
  rejectProduct,
} from "../../../lib/admin";
import type { Product, PaginationMeta } from "../../../types/product";
import { SkeletonTableRows } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";
import { useLanguage } from "../../../contexts/LanguageContext";

function getStatusClass(status?: string) {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "hidden") return "bg-gray-200 text-gray-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  if (status === "sold") return "bg-blue-100 text-blue-700";
  return "bg-gray-100 text-gray-600";
}

export default function AdminProductsPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  async function fetchProducts(currentPage = page) {
    try {
      setLoading(true);
      const res = await getAdminProducts(`?page=${currentPage}&limit=10`);
      setProducts(res.data);
      setMeta(res.meta);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts(page);
  }, [page]);

  async function handleAction(id: string, action: "approve" | "reject" | "hide") {
    if (action === "approve") await approveProduct(id);
    if (action === "reject") await rejectProduct(id);
    if (action === "hide") await hideProduct(id);
    await fetchProducts(page);
  }

  const statusLabel: Record<string, string> = {
    active: t.admin.active,
    pending: t.admin.pending,
    hidden: t.admin.hidden,
    rejected: t.admin.rejected,
    sold: t.admin.sold,
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-8 w-48 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  {[t.admin.product, t.admin.price, t.admin.status, t.admin.seller, t.admin.actions].map((h) => (
                    <th key={h} className="p-4 text-sm font-semibold text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <SkeletonTableRows rows={7} cellWidths={["w-3/4", "w-1/3", "w-1/4", "w-1/2", "w-2/3"]} />
              </tbody>
            </table>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold">{t.admin.adminProducts}</h1>
        <p className="mt-1 text-gray-500">{t.admin.adminProductsDesc}</p>

        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="p-4">{t.admin.product}</th>
                <th className="p-4">{t.admin.price}</th>
                <th className="p-4">{t.admin.status}</th>
                <th className="p-4">{t.admin.seller}</th>
                <th className="p-4">{t.admin.actions}</th>
              </tr>
            </thead>

            <tbody>
              {products.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-0">
                    <EmptyState
                      icon="📦"
                      title={t.admin.noProducts}
                      description={t.admin.noPendingProducts}
                    />
                  </td>
                </tr>
              )}
              {products.map((p) => (
                <tr key={p.id} className="border-b last:border-b-0">
                  <td className="p-4">
                    <p className="font-semibold">{p.title}</p>
                    <p className="text-sm text-gray-500">{p.brand}</p>
                  </td>

                  <td className="p-4 font-bold text-blue-600">
                    {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                  </td>

                  <td className="p-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(p.status)}`}>
                      {p.status ? (statusLabel[p.status] ?? p.status) : "—"}
                    </span>
                  </td>

                  <td className="p-4 text-gray-600">
                    {p.seller?.fullName || "—"}
                  </td>

                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(p.id, "approve")}
                        className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
                      >
                        {t.admin.approve}
                      </button>

                      <button
                        onClick={() => handleAction(p.id, "reject")}
                        className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                      >
                        {t.admin.reject}
                      </button>

                      <button
                        onClick={() => handleAction(p.id, "hide")}
                        className="rounded-lg bg-gray-600 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-700"
                      >
                        {t.admin.hide}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {meta && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
            >
              {t.common.previous}
            </button>

            <span className="font-semibold">
              {t.common.page} {meta.page} / {meta.totalPages}
            </span>

            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
            >
              {t.common.next}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
