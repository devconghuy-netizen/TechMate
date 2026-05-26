"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getUserById } from "../../../lib/users";
import { getSellerReviews, getSellerReviewStats } from "../../../lib/reviews";
import { getProducts } from "../../../lib/products";
import type { User } from "../../../types/auth";
import { SkeletonProductGrid } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";
import type { Review, ReviewStats } from "../../../types/review";
import type { Product } from "../../../types/product";
import { useLanguage } from "../../../contexts/LanguageContext";

function Avatar({ name, avatarUrl, size }: { name: string; avatarUrl?: string | null; size: "lg" | "xl" }) {
  const dim = size === "xl" ? "h-24 w-24 text-3xl" : "h-16 w-16 text-xl";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${dim} rounded-full object-cover ring-4 ring-white shadow`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 ring-4 ring-white shadow`}
    >
      {initials}
    </div>
  );
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <span>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= Math.round(rating) ? "text-yellow-400" : "text-gray-300"}>
          ★
        </span>
      ))}
    </span>
  );
}

export default function SellerProfilePage() {
  const { id } = useParams();
  const sellerId = id as string;
  const { t } = useLanguage();

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) return;

    async function loadAll() {
      const [userRes, statsRes, reviewsRes, productsRes] = await Promise.allSettled([
        getUserById(sellerId),
        getSellerReviewStats(sellerId),
        getSellerReviews(sellerId),
        getProducts(`?sellerId=${sellerId}&status=active&limit=8`),
      ]);

      if (userRes.status === "fulfilled") setUser(userRes.value);
      if (statsRes.status === "fulfilled") setStats(statsRes.value);
      if (reviewsRes.status === "fulfilled") setReviews(reviewsRes.value);
      if (productsRes.status === "fulfilled") setProducts(productsRes.value.data ?? []);

      setLoading(false);
    }

    loadAll();
  }, [sellerId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-2xl bg-white p-8 shadow">
            <div className="flex items-center gap-5">
              <div className="h-20 w-20 animate-pulse rounded-full bg-gray-200" />
              <div className="space-y-2">
                <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          </div>
          <div className="mt-8">
            <div className="h-6 w-40 animate-pulse rounded bg-gray-300" />
            <div className="mt-4">
              <SkeletonProductGrid count={3} />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return <p className="p-8 text-gray-500">{t.profile.sellerNotFound}</p>;
  }

  const maxCount =
    stats?.ratingCounts
      ? Math.max(...Object.values(stats.ratingCounts).map(Number), 1)
      : 1;

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-5xl space-y-8">

        {/* ── Seller info card ─────────────────────────────────────────────── */}
        <div className="rounded-2xl bg-white p-8 shadow">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <Avatar name={user.fullName} avatarUrl={user.avatarUrl} size="xl" />

            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user.fullName}</h1>
              <p className="mt-1 text-gray-500">{user.email}</p>

              {user.createdAt && (
                <p className="mt-1 text-xs text-gray-400">
                  {t.profile.memberSince}{" "}
                  {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                    year: "numeric",
                    month: "long",
                  })}
                </p>
              )}

              {stats && stats.totalReviews > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <StarDisplay rating={stats.averageRating} />
                  <span className="font-semibold text-gray-800">
                    {stats.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-gray-400">
                    · {stats.totalReviews} {t.productDetail.reviews.toLowerCase()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Rating stats ─────────────────────────────────────────────────── */}
        {stats && stats.totalReviews > 0 && (
          <div className="rounded-2xl bg-white p-6 shadow">
            <h2 className="mb-5 text-xl font-bold text-gray-800">{t.profile.ratingOverview}</h2>

            <div className="flex flex-col gap-6 md:flex-row">
              {/* Big number */}
              <div className="flex flex-col items-center justify-center rounded-xl bg-gray-50 px-10 py-6">
                <span className="text-5xl font-bold text-gray-900">
                  {stats.averageRating.toFixed(1)}
                </span>
                <StarDisplay rating={stats.averageRating} />
                <span className="mt-1 text-sm text-gray-500">{stats.totalReviews} {t.productDetail.reviews.toLowerCase()}</span>
              </div>

              {/* Distribution */}
              {stats.ratingCounts && (
                <div className="flex-1 space-y-2.5 py-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = stats.ratingCounts?.[String(star)] ?? 0;
                    const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-sm">
                        <span className="w-6 text-right font-medium text-gray-600">{star}★</span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-3 rounded-full bg-yellow-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-gray-500">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Products ─────────────────────────────────────────────────────── */}
        <div>
          <h2 className="mb-4 text-xl font-bold text-gray-800">
            {t.nav.products} ({products.length})
          </h2>

          {products.length === 0 ? (
            <EmptyState
              icon="📦"
              title={t.profile.noActiveProducts}
              description={t.profile.noActiveProductsDesc}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <Link key={p.id} href={`/products/${p.id}`}>
                  <div className="rounded-xl bg-white p-3 shadow transition hover:-translate-y-1 hover:shadow-lg">
                    {p.images?.[0]?.imageUrl ? (
                      <img
                        src={p.images[0].imageUrl}
                        alt={p.title}
                        className="h-36 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-36 items-center justify-center rounded-lg bg-gray-100 text-gray-400 text-sm">
                        {t.common.noImage}
                      </div>
                    )}
                    <p className="mt-2 font-semibold text-gray-900 text-sm line-clamp-1">{p.title}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{p.brand}</p>
                    <p className="mt-1 font-bold text-blue-600 text-sm">
                      {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                    </p>
                    <p className="text-xs text-gray-400">{p.condition}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* ── Reviews ──────────────────────────────────────────────────────── */}
        <div>
          <h2 className="mb-4 text-xl font-bold text-gray-800">
            {t.productDetail.reviews} ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <EmptyState
              icon="⭐"
              title={t.productDetail.noReviews}
              description={t.profile.noSellerReviewsDesc}
            />
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl bg-white p-5 shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {r.reviewer?.fullName?.[0] ?? "?"}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">
                          {r.reviewer?.fullName ?? "Anonymous"}
                        </p>
                        {r.product && (
                          <Link
                            href={`/products/${r.productId}`}
                            className="text-xs text-blue-500 hover:underline"
                          >
                            {r.product.title}
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StarDisplay rating={r.rating} />
                      <span className="text-xs text-gray-400">
                        {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                    </div>
                  </div>
                  {r.comment && (
                    <p className="mt-3 text-sm text-gray-600">{r.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </main>
  );
}
