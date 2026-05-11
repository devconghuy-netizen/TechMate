"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardStats } from "../../../lib/admin";
import type { DashboardStats } from "../../../lib/admin";
import { requireAdmin } from "../../../lib/requireAuth";
import { SkeletonStatCards } from "../../../components/Skeleton";

const ORDER_STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-400",
  confirmed: "bg-blue-400",
  paid: "bg-purple-400",
  completed: "bg-green-500",
  cancelled: "bg-red-400",
};

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  return (
    <div className={`rounded-2xl p-6 text-white shadow ${color}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-2 text-4xl font-bold">{value}</p>
      {sub && <p className="mt-1 text-sm opacity-70">{sub}</p>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requireAdmin()) return;
    getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load stats"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-9 w-56 animate-pulse rounded bg-gray-300" />
          <div className="mt-1 h-4 w-72 animate-pulse rounded bg-gray-200" />
          <div className="mt-6">
            <SkeletonStatCards />
          </div>
          <div className="mt-8 h-64 animate-pulse rounded-2xl bg-white shadow" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="mt-1 text-gray-500">Platform overview and statistics</p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/admin/products"
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50"
            >
              Manage Products
            </Link>
            <Link
              href="/admin/categories"
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow hover:bg-gray-50"
            >
              Manage Categories
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">{error}</div>
        )}

        {stats && (
          <>
            {/* ── Stat cards ─────────────────────────────────────────────── */}
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Users"
                value={(stats.totalUsers ?? 0).toLocaleString()}
                sub="Registered accounts"
                color="bg-blue-600"
              />
              <StatCard
                label="Total Products"
                value={(stats.totalProducts ?? 0).toLocaleString()}
                sub={
                  stats.pendingProducts != null
                    ? `${stats.pendingProducts} pending review`
                    : undefined
                }
                color="bg-violet-600"
              />
              <StatCard
                label="Total Orders"
                value={(stats.totalOrders ?? 0).toLocaleString()}
                sub="All time"
                color="bg-orange-500"
              />
              <StatCard
                label="Total Revenue"
                value={Number(stats.totalRevenue ?? 0).toLocaleString("vi-VN")}
                sub="VND · completed orders"
                color="bg-green-600"
              />
            </div>

            {/* ── Orders by status chart ─────────────────────────────────── */}
            {stats.ordersByStatus &&
              Object.keys(stats.ordersByStatus).length > 0 && (
                <div className="mt-8 rounded-2xl bg-white p-6 shadow">
                  <h2 className="mb-5 text-xl font-bold text-gray-800">
                    Orders by Status
                  </h2>

                  {(() => {
                    const entries = Object.entries(stats.ordersByStatus!).sort(
                      (a, b) => (b[1] ?? 0) - (a[1] ?? 0),
                    );
                    const maxVal = Math.max(...entries.map(([, v]) => v ?? 0), 1);
                    return (
                      <div className="space-y-4">
                        {entries.map(([status, count]) => {
                          const pct = (((count ?? 0) / maxVal) * 100).toFixed(1);
                          const barColor =
                            ORDER_STATUS_COLORS[status] ?? "bg-gray-400";
                          return (
                            <div key={status} className="flex items-center gap-4">
                              <span className="w-24 text-right text-sm font-medium capitalize text-gray-600">
                                {status}
                              </span>
                              <div className="h-6 flex-1 overflow-hidden rounded-full bg-gray-100">
                                <div
                                  className={`h-6 rounded-full transition-all ${barColor}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="w-10 text-right text-sm font-bold text-gray-700">
                                {count ?? 0}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

            {/* ── Quick links ────────────────────────────────────────────── */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Link
                href="/admin/products"
                className="rounded-2xl bg-white p-5 shadow transition hover:-translate-y-1 hover:shadow-md"
              >
                <p className="text-2xl">📦</p>
                <p className="mt-2 font-semibold text-gray-800">Products</p>
                <p className="text-sm text-gray-500">
                  Approve, reject, or hide listings
                </p>
              </Link>
              <Link
                href="/admin/categories"
                className="rounded-2xl bg-white p-5 shadow transition hover:-translate-y-1 hover:shadow-md"
              >
                <p className="text-2xl">🏷️</p>
                <p className="mt-2 font-semibold text-gray-800">Categories</p>
                <p className="text-sm text-gray-500">
                  Create and manage categories
                </p>
              </Link>
              <Link
                href="/products"
                className="rounded-2xl bg-white p-5 shadow transition hover:-translate-y-1 hover:shadow-md"
              >
                <p className="text-2xl">🛒</p>
                <p className="mt-2 font-semibold text-gray-800">Marketplace</p>
                <p className="text-sm text-gray-500">Browse all products</p>
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
