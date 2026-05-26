"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardStats } from "../../../lib/admin";
import type { DashboardStats } from "../../../lib/admin";
import { requireAdmin } from "../../../lib/requireAuth";

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

const ORDER_STATUS_VI: Record<string, string> = {
  pending: "Chờ TT",
  paid: "Đã TT",
  confirmed: "Xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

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

/* ------------------------------------------------------------------ */
/*  Atoms                                                               */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Loading skeleton                                                    */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Page                                                                */
/* ------------------------------------------------------------------ */

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requireAdmin()) return;
    getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Không thể tải thống kê"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton />;

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Tổng quan hoạt động nền tảng &mdash;{" "}
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                ✓ Chỉ tính người dùng đã xác minh email
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              Quản lý sản phẩm
            </Link>
            <Link href="/admin/categories" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              Danh mục
            </Link>
            <Link href="/admin/reports" className="relative rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50">
              Báo cáo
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
            {/* ── Big stat cards ────────────────────────────────────── */}
            <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              <BigCard
                label="Người dùng"
                value={fmt(stats.verifiedUsers)}
                sub={`/ ${fmt(stats.totalUsers)} tổng đăng ký`}
                icon="👥"
                color="bg-blue-600"
              />
              <BigCard
                label="Sản phẩm *"
                value={fmt(stats.totalProducts)}
                sub={`${fmt(stats.activeProducts)} đang bán`}
                icon="📦"
                color="bg-violet-600"
              />
              <BigCard
                label="Đơn hàng *"
                value={fmt(stats.totalOrders)}
                sub={`${fmt(stats.completedOrders)} hoàn thành`}
                icon="🛒"
                color="bg-orange-500"
              />
              <BigCard
                label="Doanh thu *"
                value={fmtVnd(stats.totalRevenue)}
                sub="VND · đơn đã hoàn thành"
                icon="💰"
                color="bg-green-600"
              />
            </div>
            <p className="mt-2 text-right text-xs text-gray-400">
              * Chỉ tính giao dịch của người dùng đã xác minh email
            </p>

            {/* ── Three info cards ──────────────────────────────────── */}
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">

              {/* Products breakdown */}
              <SectionCard title="Sản phẩm theo trạng thái">
                <div className="space-y-3">
                  <MiniStat label="Đang bán (active)"      value={stats.activeProducts}   color="bg-green-500" />
                  <MiniStat label="Chờ duyệt (pending)"   value={stats.pendingProducts}  color="bg-yellow-400" />
                  <MiniStat label="Đã bán (sold)"          value={stats.soldProducts}     color="bg-blue-500" />
                  <MiniStat label="Bị ẩn (hidden)"         value={stats.hiddenProducts}   color="bg-gray-400" />
                  <MiniStat label="Bị từ chối (rejected)"  value={stats.rejectedProducts} color="bg-red-400" />
                  <div className="mt-3 border-t pt-3">
                    <Link href="/admin/products" className="text-xs font-semibold text-blue-600 hover:underline">
                      Xem tất cả sản phẩm →
                    </Link>
                  </div>
                </div>
              </SectionCard>

              {/* Orders breakdown */}
              <SectionCard title="Đơn hàng theo trạng thái">
                <div className="space-y-3">
                  <MiniStat label="Chờ thanh toán"  value={stats.ordersByStatus?.pending   ?? 0} color="bg-yellow-400" />
                  <MiniStat label="Đã thanh toán"   value={stats.ordersByStatus?.paid      ?? 0} color="bg-blue-500" />
                  <MiniStat label="Đã xác nhận"     value={stats.ordersByStatus?.confirmed ?? 0} color="bg-indigo-500" />
                  <MiniStat label="Hoàn thành"      value={stats.ordersByStatus?.completed ?? 0} color="bg-green-500" />
                  <MiniStat label="Đã hủy"          value={stats.ordersByStatus?.cancelled ?? 0} color="bg-red-400" />
                </div>
              </SectionCard>

              {/* Other stats */}
              <SectionCard title="Thống kê khác">
                <div className="space-y-3">
                  <MiniStat label="Danh mục"      value={stats.totalCategories}    color="bg-teal-500" />
                  <MiniStat label="Cuộc trò chuyện" value={stats.totalConversations} color="bg-cyan-500" />
                  <MiniStat label="Tin nhắn"       value={stats.totalMessages}      color="bg-sky-500" />
                  <MiniStat label="Báo cáo SP"     value={stats.totalReports}       color="bg-orange-500" />
                  <MiniStat label="Báo cáo chờ"    value={stats.pendingReports}     color="bg-red-500" />
                  <div className="mt-3 border-t pt-3">
                    <Link href="/admin/reports" className="text-xs font-semibold text-blue-600 hover:underline">
                      Xem báo cáo cần xử lý →
                    </Link>
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* ── Orders bar chart ──────────────────────────────────── */}
            {Object.keys(stats.ordersByStatus ?? {}).length > 0 && (
              <div className="mt-5 rounded-2xl bg-white p-6 shadow">
                <h2 className="mb-5 text-base font-bold text-gray-800">Biểu đồ đơn hàng theo trạng thái</h2>
                {(() => {
                  const order: Array<keyof typeof ORDER_STATUS_VI> = ["pending", "paid", "confirmed", "completed", "cancelled"];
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
                            <span className="w-24 flex-shrink-0 text-right text-sm font-medium text-gray-600">
                              {ORDER_STATUS_VI[status] ?? status}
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

            {/* ── Quick links ───────────────────────────────────────── */}
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { href: "/admin/products", icon: "📦", label: "Sản phẩm", desc: "Duyệt & quản lý" },
                { href: "/admin/categories", icon: "🏷️", label: "Danh mục", desc: "Tạo & chỉnh sửa" },
                { href: "/admin/reports", icon: "🚨", label: "Báo cáo", desc: "Xem xét vi phạm" },
                { href: "/products", icon: "🛒", label: "Marketplace", desc: "Xem trang người dùng" },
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
