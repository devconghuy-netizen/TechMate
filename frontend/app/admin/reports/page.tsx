"use client";

import { useEffect, useState } from "react";
import {
  dismissReport,
  getAdminReports,
  reviewReport,
} from "../../../lib/reports";
import type { AdminReport } from "../../../lib/reports";
import type { PaginationMeta } from "../../../types/product";
import { SkeletonTableRows } from "../../../components/Skeleton";

function getStatusClass(status: string) {
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "reviewed") return "bg-green-100 text-green-700";
  if (status === "dismissed") return "bg-gray-200 text-gray-600";
  return "bg-gray-100 text-gray-600";
}

function getReasonLabel(reason: string) {
  if (reason === "spam") return "Spam";
  if (reason === "fraud") return "Gian lận";
  if (reason === "inappropriate") return "Nội dung không phù hợp";
  if (reason === "other") return "Khác";
  return reason;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);

  async function fetchReports(currentPage = page) {
    try {
      setLoading(true);
      const res = await getAdminReports(`?page=${currentPage}&limit=10`);
      setReports(res.data);
      setMeta(res.meta);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReports(page);
  }, [page]);

  async function handleAction(id: string, action: "review" | "dismiss") {
    setActioningId(id);
    try {
      if (action === "review") await reviewReport(id);
      if (action === "dismiss") await dismissReport(id);
      await fetchReports(page);
    } finally {
      setActioningId(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-9 w-56 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  {["Sản phẩm", "Người báo cáo", "Lý do", "Mô tả", "Trạng thái", "Ngày tạo", "Hành động"].map((h) => (
                    <th key={h} className="p-4 text-sm font-semibold text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <SkeletonTableRows rows={6} cellWidths={["w-3/4", "w-1/2", "w-1/3", "w-2/3", "w-1/4", "w-1/3", "w-2/3"]} />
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
        <h1 className="text-3xl font-bold">Báo cáo sản phẩm</h1>
        <p className="mt-1 text-gray-500">
          Xem xét và xử lý các báo cáo từ người dùng.
        </p>

        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              Không có báo cáo nào.
            </p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-4">Sản phẩm</th>
                  <th className="p-4">Người báo cáo</th>
                  <th className="p-4">Lý do</th>
                  <th className="p-4">Mô tả</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Ngày tạo</th>
                  <th className="p-4">Hành động</th>
                </tr>
              </thead>

              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b last:border-b-0">
                    <td className="p-4">
                      <p className="font-semibold">
                        {r.product?.title || r.productId}
                      </p>
                    </td>

                    <td className="p-4 text-gray-600">
                      {r.reporter?.fullName || r.reporterId}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                        {getReasonLabel(r.reason)}
                      </span>
                    </td>

                    <td className="max-w-xs p-4 text-sm text-gray-600">
                      {r.description ? (
                        <span title={r.description}>
                          {r.description.length > 80
                            ? r.description.slice(0, 80) + "…"
                            : r.description}
                        </span>
                      ) : (
                        <span className="italic text-gray-400">—</span>
                      )}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(r.status)}`}
                      >
                        {r.status}
                      </span>
                    </td>

                    <td className="p-4 text-sm text-gray-500">
                      {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                    </td>

                    <td className="p-4">
                      {r.status === "pending" ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAction(r.id, "review")}
                            disabled={actioningId === r.id}
                            className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            Mark as Reviewed
                          </button>

                          <button
                            onClick={() => handleAction(r.id, "dismiss")}
                            disabled={actioningId === r.id}
                            className="rounded-lg bg-gray-500 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-600 disabled:opacity-50"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm italic text-gray-400">
                          Đã xử lý
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
            >
              Previous
            </button>

            <span className="font-semibold">
              Page {meta.page} / {meta.totalPages}
            </span>

            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
