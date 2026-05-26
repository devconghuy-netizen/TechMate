"use client";

import { Fragment, useEffect, useState } from "react";
import {
  dismissReport,
  getAdminReports,
  reviewReport,
  sendReportNotification,
} from "../../../lib/reports";
import type { AdminReport } from "../../../lib/reports";
import type { PaginationMeta } from "../../../types/product";
import { SkeletonTableRows } from "../../../components/Skeleton";
import { useLanguage } from "../../../contexts/LanguageContext";

function getStatusClass(status: string) {
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "reviewed") return "bg-green-100 text-green-700";
  if (status === "dismissed") return "bg-gray-200 text-gray-600";
  return "bg-gray-100 text-gray-600";
}

export default function AdminReportsPage() {
  const { t } = useLanguage();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const [notifyOpenId, setNotifyOpenId] = useState<string | null>(null);
  const [notifyMessage, setNotifyMessage] = useState("");
  const [notifySending, setNotifySending] = useState(false);
  const [notifyResult, setNotifyResult] = useState<{ id: string; ok: boolean; msg: string } | null>(null);

  const reasonLabel: Record<string, string> = {
    spam: t.admin.reasonSpam,
    fraud: t.admin.reasonFraud,
    inappropriate: t.admin.reasonInappropriate,
    other: t.admin.reasonOther,
  };

  const statusLabel: Record<string, string> = {
    pending: t.admin.pending,
    reviewed: t.admin.reviewed,
    dismissed: t.admin.dismissed,
  };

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

  function openNotify(id: string) {
    setNotifyOpenId(id);
    setNotifyMessage("");
    setNotifyResult(null);
  }

  async function handleSendNotify(reportId: string) {
    if (!notifyMessage.trim()) return;
    setNotifySending(true);
    try {
      await sendReportNotification(reportId, notifyMessage.trim());
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, notifiedAt: new Date().toISOString() } : r,
        ),
      );
      setNotifyResult({ id: reportId, ok: true, msg: t.admin.notificationSent });
      setNotifyMessage("");
    } catch (e) {
      setNotifyResult({ id: reportId, ok: false, msg: e instanceof Error ? e.message : t.admin.notificationFailed });
    } finally {
      setNotifySending(false);
    }
  }

  const headers = [
    t.admin.reportedProduct,
    t.admin.reporter,
    t.admin.reason,
    t.admin.description,
    t.admin.status,
    t.admin.createdAt,
    t.admin.actions,
  ];

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-9 w-56 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  {headers.map((h) => (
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
        <h1 className="text-3xl font-bold">{t.admin.reports}</h1>
        <p className="mt-1 text-gray-500">{t.admin.reportsDesc}</p>

        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-gray-500">{t.admin.noProducts}</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  {headers.map((h) => (
                    <th key={h} className="p-4">{h}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {reports.map((r) => (
                  <Fragment key={r.id}>
                    <tr className="border-b">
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
                          {reasonLabel[r.reason] ?? r.reason}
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
                        <div className="flex flex-col gap-1.5">
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(r.status)}`}>
                            {statusLabel[r.status] ?? r.status}
                          </span>
                          {r.notifiedAt && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700"
                              title={`${t.admin.notificationSent} ${new Date(r.notifiedAt).toLocaleString("vi-VN")}`}
                            >
                              ✓ {t.admin.notificationSent}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 text-sm text-gray-500">
                        {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          {r.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleAction(r.id, "review")}
                                disabled={actioningId === r.id}
                                className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                              >
                                {t.admin.reviewed}
                              </button>
                              <button
                                onClick={() => handleAction(r.id, "dismiss")}
                                disabled={actioningId === r.id}
                                className="rounded-lg bg-gray-400 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-500 disabled:opacity-50"
                              >
                                {t.admin.dismissed}
                              </button>
                            </>
                          )}
                          <button
                            onClick={() =>
                              notifyOpenId === r.id
                                ? setNotifyOpenId(null)
                                : openNotify(r.id)
                            }
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              notifyOpenId === r.id
                                ? "bg-blue-200 text-blue-800"
                                : r.notifiedAt
                                ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
                                : "bg-blue-600 text-white hover:bg-blue-700"
                            }`}
                          >
                            {r.notifiedAt ? t.admin.replyAgain : t.admin.reply}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {notifyOpenId === r.id && (
                      <tr className="bg-blue-50">
                        <td colSpan={7} className="px-6 py-4">
                          <p className="mb-2 text-sm font-semibold text-blue-800">
                            {t.admin.sendTo}{" "}
                            <span className="font-bold">{r.reporter?.fullName || t.admin.reporter}</span>
                          </p>
                          <div className="flex gap-3">
                            <textarea
                              className="flex-1 rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                              rows={3}
                              placeholder={`${t.admin.replyPlaceholder} "${r.product?.title ?? ""}"...`}
                              value={notifyMessage}
                              onChange={(e) => {
                                setNotifyMessage(e.target.value);
                                setNotifyResult(null);
                              }}
                            />
                            <div className="flex flex-col gap-2">
                              <button
                                onClick={() => handleSendNotify(r.id)}
                                disabled={notifySending || !notifyMessage.trim()}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                              >
                                {notifySending ? t.admin.sending : t.admin.send}
                              </button>
                              <button
                                onClick={() => setNotifyOpenId(null)}
                                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-600 border hover:bg-gray-50"
                              >
                                {t.admin.close}
                              </button>
                            </div>
                          </div>
                          {notifyResult?.id === r.id && (
                            <p className={`mt-2 text-sm font-medium ${notifyResult.ok ? "text-green-600" : "text-red-600"}`}>
                              {notifyResult.msg}
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
