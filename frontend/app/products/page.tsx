"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProducts, calcDiscountedPrice } from "../../lib/products";
import { getCategories } from "../../lib/categories";
import { toggleWishlist, getWishlist } from "../../lib/wishlist";
import type { Product, ProductListResponse, Category } from "../../types/product";
import { useLanguage } from "../../contexts/LanguageContext";

const LIMIT = 12;

export default function ProductsPage() {
  const { t } = useLanguage();
  const router = useRouter();

  function conditionLabel(c: string) {
    if (c === "new") return t.products.conditionNew;
    if (c === "like_new") return t.products.conditionLikeNew;
    if (c === "used") return t.products.conditionUsed;
    return c;
  }
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<ProductListResponse["meta"] | null>(null);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // filter draft state (not yet applied)
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [location, setLocation] = useState("");
  const [condition, setCondition] = useState("");

  const [page, setPage] = useState(1);

  // track active filter count for badge (price range counts as 1)
  const activeCount = [
    search.trim(),
    brand.trim(),
    categoryId,
    minPrice.trim() || maxPrice.trim(),
    location.trim(),
    condition,
  ].filter(Boolean).length;

  // load categories once
  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("accessToken"));
    setWishlistIds(new Set(getWishlist().map((p) => p.id)));
  }, []);

  // Fetch với giá trị filter tường minh — tránh closure stale khi gọi từ chip onRemove
  async function fetchWithFilters(
    s: string, b: string, cat: string, minP: string, maxP: string, loc: string, cond: string,
    p = 1,
  ) {
    const params = new URLSearchParams();
    params.set("page", String(p));
    params.set("limit", String(LIMIT));
    if (s.trim()) params.set("search", s.trim());
    if (b.trim()) params.set("brand", b.trim());
    if (cat) params.set("categoryId", cat);
    if (minP.trim()) params.set("minPrice", minP.trim());
    if (maxP.trim()) params.set("maxPrice", maxP.trim());
    if (loc.trim()) params.set("location", loc.trim());
    if (cond) params.set("condition", cond);
    try {
      setLoading(true);
      const res = await getProducts(`?${params.toString()}`);
      setProducts(res.data);
      setMeta(res.meta);
    } finally {
      setLoading(false);
    }
  }

  // Load lần đầu
  useEffect(() => {
    fetchWithFilters("", "", "", "", "", "", "", 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleApply() {
    setPage(1);
    fetchWithFilters(search, brand, categoryId, minPrice, maxPrice, location, condition, 1);
  }

  function handleReset() {
    setSearch("");
    setBrand("");
    setCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setLocation("");
    setCondition("");
    setPage(1);
    fetchWithFilters("", "", "", "", "", "", "", 1);
  }

  function handleToggleWishlist(e: React.MouseEvent, product: Product) {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    const isNow = toggleWishlist(product);
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (isNow) next.add(product.id);
      else next.delete(product.id);
      return next;
    });
  }

  const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none";
  const labelClass = "mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500";

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">TechMate {t.products.title}</h1>
        </div>

        <div className="flex gap-6 items-start">
          {/* ── Sidebar filter ── */}
          <aside className="w-64 shrink-0 rounded-xl bg-white p-5 shadow">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-bold text-gray-800">{t.products.filters}</span>
              {activeCount > 0 && (
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                  {activeCount}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {/* Search */}
              <div>
                <label className={labelClass}>{t.products.search}</label>
                <input
                  placeholder={t.products.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleApply()}
                  className={inputClass}
                />
              </div>

              {/* Category */}
              <div>
                <label className={labelClass}>{t.products.category}</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.products.allCategories}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Condition */}
              <div>
                <label className={labelClass}>{t.products.condition}</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.products.allConditions}</option>
                  <option value="new">{t.products.conditionNew}</option>
                  <option value="like_new">{t.products.conditionLikeNew}</option>
                  <option value="used">{t.products.conditionUsed}</option>
                </select>
              </div>

              {/* Price range */}
              <div>
                <label className={labelClass}>{t.products.priceRange}</label>
                <div className="flex gap-2">
                  <input
                    placeholder="Từ"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className={inputClass}
                    type="number"
                    min={0}
                  />
                  <input
                    placeholder="Đến"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className={inputClass}
                    type="number"
                    min={0}
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className={labelClass}>{t.products.location}</label>
                <input
                  placeholder="TP. Hồ Chí Minh..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleApply()}
                  className={inputClass}
                />
              </div>

              {/* Brand */}
              <div>
                <label className={labelClass}>{t.products.brand}</label>
                <input
                  placeholder="Apple, Samsung..."
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleApply()}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 space-y-2">
              <button
                onClick={handleApply}
                className="w-full rounded-lg bg-blue-600 py-2 font-semibold text-white hover:bg-blue-700"
              >
                {t.products.apply}
              </button>
              {activeCount > 0 && (
                <button
                  onClick={handleReset}
                  className="w-full rounded-lg bg-gray-100 py-2 font-semibold text-gray-700 hover:bg-gray-200"
                >
                  {t.products.clearFilters}
                </button>
              )}
            </div>
          </aside>

          {/* ── Product area ── */}
          <div className="min-w-0 flex-1">
            {/* Result count bar */}
            <div className="mb-4 rounded-xl bg-white px-4 py-3 shadow">
              <span className="text-sm text-gray-500">
                {loading ? t.common.loading : `${meta?.total ?? 0} ${t.products.title.toLowerCase()}`}
              </span>
            </div>

            {/* Active filter chips */}
            {activeCount > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {search.trim() && (
                  <Chip label={`"${search.trim()}"`} onRemove={() => {
                    setSearch("");
                    fetchWithFilters("", brand, categoryId, minPrice, maxPrice, location, condition);
                  }} />
                )}
                {categoryId && (
                  <Chip
                    label={categories.find((c) => c.id === categoryId)?.name ?? categoryId}
                    onRemove={() => {
                      setCategoryId("");
                      fetchWithFilters(search, brand, "", minPrice, maxPrice, location, condition);
                    }}
                  />
                )}
                {condition && (
                  <Chip label={conditionLabel(condition)} onRemove={() => {
                    setCondition("");
                    fetchWithFilters(search, brand, categoryId, minPrice, maxPrice, location, "");
                  }} />
                )}
                {(minPrice || maxPrice) && (
                  <Chip
                    label={`${minPrice || "0"} – ${maxPrice || "∞"} VND`}
                    onRemove={() => {
                      setMinPrice(""); setMaxPrice("");
                      fetchWithFilters(search, brand, categoryId, "", "", location, condition);
                    }}
                  />
                )}
                {location.trim() && (
                  <Chip label={location.trim()} onRemove={() => {
                    setLocation("");
                    fetchWithFilters(search, brand, categoryId, minPrice, maxPrice, "", condition);
                  }} />
                )}
                {brand.trim() && (
                  <Chip label={brand.trim()} onRemove={() => {
                    setBrand("");
                    fetchWithFilters(search, "", categoryId, minPrice, maxPrice, location, condition);
                  }} />
                )}
              </div>
            )}

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-xl bg-white shadow" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-xl bg-white p-12 text-center shadow">
                <p className="text-gray-400 text-lg">{t.products.noProducts}</p>
                {activeCount > 0 && (
                  <button
                    onClick={handleReset}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    {t.products.clearFilters}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <div key={p.id} className="relative">
                    <Link href={`/products/${p.id}`}>
                      <div className="cursor-pointer rounded-xl bg-white p-4 shadow transition hover:-translate-y-1 hover:shadow-lg">
                        <div className="relative h-44 w-full overflow-hidden rounded-lg bg-gray-100">
                          {p.images?.[0]?.imageUrl ? (
                            <Image
                              src={p.images[0].imageUrl}
                              alt={p.title}
                              fill
                              className="object-cover"
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-gray-400 text-sm">
                              {t.common.noImage}
                            </div>
                          )}
                        </div>

                        <h2 className="mt-3 line-clamp-2 text-base font-semibold leading-snug">
                          {p.title}
                        </h2>

                        <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                          {p.brand && <span>{p.brand}</span>}
                          {p.brand && p.condition && <span>·</span>}
                          {p.condition && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5">
                              {conditionLabel(p.condition)}
                            </span>
                          )}
                        </div>

                        {p.location && (
                          <p className="mt-1 truncate text-xs text-gray-400">
                            📍 {p.location}
                          </p>
                        )}

                        {(() => {
                          const discounted = calcDiscountedPrice(Number(p.price), p.discountPercent);
                          return discounted ? (
                            <div className="mt-2">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-blue-600">
                                  {discounted.toLocaleString("vi-VN")} {p.currency}
                                </p>
                                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-bold text-white">
                                  -{p.discountPercent}%
                                </span>
                              </div>
                              <p className="text-xs text-gray-400 line-through">
                                {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                              </p>
                            </div>
                          ) : (
                            <p className="mt-2 font-bold text-blue-600">
                              {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                            </p>
                          );
                        })()}
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => handleToggleWishlist(e, p)}
                      className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-md transition hover:scale-110"
                      title={wishlistIds.has(p.id) ? "Xóa khỏi wishlist" : "Thêm vào wishlist"}
                    >
                      <span
                        className={`text-lg leading-none ${
                          wishlistIds.has(p.id) ? "text-red-500" : "text-gray-400"
                        }`}
                      >
                        {wishlistIds.has(p.id) ? "♥" : "♡"}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => {
                    const p = page - 1;
                    setPage(p);
                    fetchWithFilters(search, brand, categoryId, minPrice, maxPrice, location, condition, p);
                  }}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-40"
                >
                  ← {t.common.previous}
                </button>
                <span className="font-semibold text-gray-700">
                  {meta.page} / {meta.totalPages}
                </span>
                <button
                  disabled={page >= meta.totalPages}
                  onClick={() => {
                    const p = page + 1;
                    setPage(p);
                    fetchWithFilters(search, brand, categoryId, minPrice, maxPrice, location, condition, p);
                  }}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-40"
                >
                  {t.common.next} →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
      {label}
      <button
        onClick={onRemove}
        className="ml-1 text-blue-400 hover:text-blue-700"
        aria-label="Remove filter"
      >
        ×
      </button>
    </span>
  );
}
