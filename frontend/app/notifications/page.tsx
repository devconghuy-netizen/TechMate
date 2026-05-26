"use client";

import { useEffect, useState } from "react";
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../../lib/notifications";
import type { Notification } from "../../lib/notifications";
import type { PaginationMeta } from "../../types/product";
import { SkeletonNotificationRow } from "../../components/Skeleton";
import { useLanguage } from "../../contexts/LanguageContext";

export default function NotificationsPage() {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  async function fetchNotifications(currentPage = page) {
    try {
      setLoading(true);
      const res = await getNotifications(`?page=${currentPage}&limit=15`);
      setNotifications(res.data);
      setMeta(res.meta);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNotifications(page);
  }, [page]);

  function dispatchUpdate() {
    window.dispatchEvent(new Event("notificationsUpdated"));
  }

  async function handleMarkAsRead(n: Notification) {
    if (n.isRead) return;
    await markNotificationAsRead(n.id);
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)),
    );
    dispatchUpdate();
  }

  async function handleMarkAll() {
    setMarkingAll(true);
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      dispatchUpdate();
    } finally {
      setMarkingAll(false);
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-3xl">
          <div className="h-9 w-40 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 divide-y overflow-hidden rounded-xl bg-white shadow">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonNotificationRow key={i} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t.notifications.title}</h1>
            {unreadCount > 0 && (
              <p className="mt-1 text-sm text-gray-500">
                {unreadCount} {t.notifications.unread}
              </p>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAll}
              disabled={markingAll}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {markingAll ? t.common.loading : t.notifications.markAllRead}
            </button>
          )}
        </div>

        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              {t.notifications.noNotifications}
            </p>
          ) : (
            <ul className="divide-y">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  onClick={() => handleMarkAsRead(n)}
                  className={`flex cursor-pointer items-start gap-3 p-4 transition-colors hover:bg-gray-50 ${
                    !n.isRead ? "bg-blue-50" : ""
                  }`}
                >
                  {!n.isRead && (
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />
                  )}
                  {n.isRead && <span className="mt-1.5 h-2.5 w-2.5 shrink-0" />}

                  <div className="min-w-0 flex-1">
                    {n.title && (
                      <p className={`text-sm ${!n.isRead ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>
                        {n.title}
                      </p>
                    )}
                    <p className={`text-sm ${!n.isRead ? "text-gray-800" : "text-gray-500"}`}>
                      {n.body ?? n.message ?? n.type}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(n.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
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
