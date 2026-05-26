"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardStats } from "../../../lib/admin";
import type { DashboardStats } from "../../../lib/admin";
import { requireAdmin } from "../../../lib/requireAuth";
import { useLanguage } from "../../../contexts/LanguageContext";

const ORDER_STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-400",
  paid: "bg-blue-500",
  confirmed: "bg-indigo-500",
  completed: "bg-green-500",
  cancelled: "bg-red-400",
};

function fmt(n: number) {
  return n.toLocaleString("vi-VN");
}

function fmtVnd(n: number) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} tr`;
  return `${fmt(n)}`;
}

function BigCard({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: string;
  color: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 text-white shadow-lg ${color}`}>
      <div className="absolute -right-4 -top-4 text-7xl opacity-10 select-none">{icon}</div>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-2 text-4xl font-bold tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-sm opacity-70">{sub}</p>}
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${color}`} />
        <span className="text-sm text-gray-600">{label}</span>
      </div>
      <span className="text-sm font-bold text-gray-800">{fmt(value)}</span>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow">
      <h2 className="mb-4 text-base font-bold text-gray-800">{title}</h2>
      {children}
    </div>
  );
}

function Skeleton() {
  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="h-9 w-56 animate-pulse rounded bg-gray-300" />
        <div className="mt-1 h-4 w-72 animate-pulse rounded bg-gray-200" />
        <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-gray-300" />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-white shadow" />
          ))}
        </div>
        <div className="mt-5 h-52 animate-pulse rounded-2xl bg-white shadow" />
      </div>
    </main>
  );
}

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requireAdmin()) return;
    getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : t.common.error))
      .finally(() => setLoading(false));
  }, []);

  const orderStatusLabel: Record<string, string> = {
    pending: t.orders.statusPending,
    paid: t.orders.statusPaid,
    confirmed: t.orders.statusConfirmed,
    completed: t.orders.statusCompleted,
    cancelled: t.orders.statusCancelled,
  };

  if (loading) return <Skeleton />;

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t.admin.dashboard}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {t.admin.overview} &mdash;{" "}
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                ✓ {t.admin.verifiedNote}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              {t.admin.manageProducts}
            </Link>
            <Link href="/admin/categories" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              {t.admin.manageCategories}
            </Link>
            <Link href="/admin/reports" className="relative rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              {t.admin.manageReports}
              {stats && (stats.pendingReports ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {stats.pendingReports}
                </span>
              )}
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</div>
        )}

        {stats && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              <BigCard
                label={t.admin.users}
                value={fmt(stats.verifiedUsers)}
                sub={`/ ${fmt(stats.totalUsers)} ${t.admin.users.toLowerCase()}`}
                icon="👥"
                color="bg-blue-600"
              />
              <BigCard
                label={t.admin.products}
                value={fmt(stats.totalProducts)}
                sub={`${fmt(stats.activeProducts)} ${t.admin.active.toLowerCase()}`}
                icon="📦"
                color="bg-violet-600"
              />
              <BigCard
                label={t.admin.orders}
                value={fmt(stats.totalOrders)}
                sub={`${fmt(stats.completedOrders)} ${t.orders.statusCompleted.toLowerCase()}`}
                icon="🛒"
                color="bg-orange-500"
              />
              <BigCard
                label={t.admin.revenue}
                value={fmtVnd(stats.totalRevenue)}
                sub={`VND · ${t.orders.statusCompleted.toLowerCase()}`}
                icon="💰"
                color="bg-green-600"
              />
            </div>
            <p className="mt-2 text-right text-xs text-gray-400">
              * {t.admin.verifiedNote}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              <SectionCard title={`${t.admin.products} (${t.admin.status})`}>
                <div className="space-y-3">
                  <MiniStat label={t.admin.active}    value={stats.activeProducts}   color="bg-green-500" />
                  <MiniStat label={t.admin.pending}   value={stats.pendingProducts}  color="bg-yellow-400" />
                  <MiniStat label={t.admin.sold}      value={stats.soldProducts}     color="bg-blue-500" />
                  <MiniStat label={t.admin.hidden}    value={stats.hiddenProducts}   color="bg-gray-400" />
                  <MiniStat label={t.admin.rejected}  value={stats.rejectedProducts} color="bg-red-400" />
                  <div className="mt-3 border-t pt-3">
                    <Link href="/admin/products" className="text-xs font-semibold text-blue-600 hover:underline">
                      {t.admin.manageProducts} →
                    </Link>
                  </div>
                </div>
              </SectionCard>

              <SectionCard title={`${t.admin.orders} (${t.admin.status})`}>
                <div className="space-y-3">
                  <MiniStat label={t.orders.statusPending}   value={stats.ordersByStatus?.pending   ?? 0} color="bg-yellow-400" />
                  <MiniStat label={t.orders.statusPaid}      value={stats.ordersByStatus?.paid      ?? 0} color="bg-blue-500" />
                  <MiniStat label={t.orders.statusConfirmed} value={stats.ordersByStatus?.confirmed ?? 0} color="bg-indigo-500" />
                  <MiniStat label={t.orders.statusCompleted} value={stats.ordersByStatus?.completed ?? 0} color="bg-green-500" />
                  <MiniStat label={t.orders.statusCancelled} value={stats.ordersByStatus?.cancelled ?? 0} color="bg-red-400" />
                </div>
              </SectionCard>

              <SectionCard title={t.admin.overview}>
                <div className="space-y-3">
                  <MiniStat label={t.admin.categories}   value={stats.totalCategories}    color="bg-teal-500" />
                  <MiniStat label="Conversations"        value={stats.totalConversations} color="bg-cyan-500" />
                  <MiniStat label="Messages"             value={stats.totalMessages}      color="bg-sky-500" />
                  <MiniStat label={t.admin.reports}      value={stats.totalReports}       color="bg-orange-500" />
                  <MiniStat label={`${t.admin.reports} (${t.admin.pending})`} value={stats.pendingReports} color="bg-red-500" />
                  <div className="mt-3 border-t pt-3">
                    <Link href="/admin/reports" className="text-xs font-semibold text-blue-600 hover:underline">
                      {t.admin.manageReports} →
                    </Link>
                  </div>
                </div>
              </SectionCard>
            </div>

            {Object.keys(stats.ordersByStatus ?? {}).length > 0 && (
              <div className="mt-5 rounded-2xl bg-white p-6 shadow">
                <h2 className="mb-5 text-base font-bold text-gray-800">
                  {t.admin.orders} — {t.admin.status}
                </h2>
                {(() => {
                  const order: string[] = ["pending", "paid", "confirmed", "completed", "cancelled"];
                  const entries = order
                    .filter((s) => stats.ordersByStatus[s] !== undefined)
                    .map((s) => [s, stats.ordersByStatus[s] ?? 0] as [string, number]);
                  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
                  return (
                    <div className="space-y-3">
                      {entries.map(([status, count]) => {
                        const pct = ((count / maxVal) * 100).toFixed(1);
                        const barColor = ORDER_STATUS_COLOR[status] ?? "bg-gray-400";
                        return (
                          <div key={status} className="flex items-center gap-3">
                            <span className="w-28 flex-shrink-0 text-right text-sm font-medium text-gray-600">
                              {orderStatusLabel[status] ?? status}
                            </span>
                            <div className="h-7 flex-1 overflow-hidden rounded-full bg-gray-100">
                              <div
                                className={`flex h-7 items-center justify-end rounded-full pr-2 transition-all ${barColor}`}
                                style={{ width: `${Math.max(Number(pct), 4)}%` }}
                              >
                                {count > 0 && (
                                  <span className="text-xs font-bold text-white">{fmt(count)}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { href: "/admin/products", icon: "📦", label: t.admin.products, desc: t.admin.adminProductsDesc },
                { href: "/admin/categories", icon: "🏷️", label: t.admin.categories, desc: t.admin.categoriesDesc },
                { href: "/admin/reports", icon: "🚨", label: t.admin.reports, desc: t.admin.reportsDesc },
                { href: "/products", icon: "🛒", label: "Marketplace", desc: t.products.title },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-2xl bg-white p-5 shadow transition hover:-translate-y-1 hover:shadow-md"
                >
                  <p className="text-2xl">{item.icon}</p>
                  <p className="mt-2 font-semibold text-gray-800">{item.label}</p>
                  <p className="text-xs text-gray-500">{item.desc}</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
