"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getProductById } from "../../../lib/products";
import { startConversation } from "../../../lib/conversations";
import { createOrder } from "../../../lib/orders";
import { submitReview, getSellerReviews, getSellerReviewStats } from "../../../lib/reviews";
import { toggleWishlist, isInWishlist } from "../../../lib/wishlist";
import { submitReport } from "../../../lib/reports";
import type { ReportReason } from "../../../lib/reports";
import type { Product } from "../../../types/product";
import type { Review, ReviewStats } from "../../../types/review";
import { EmptyState } from "../../../components/EmptyState";

const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "spam", label: "Spam" },
  { value: "fraud", label: "Lừa đảo" },
  { value: "inappropriate", label: "Nội dung không phù hợp" },
  { value: "other", label: "Khác" },
];

function ReportModal({
  onClose,
  onSubmit,
  loading,
  error,
  success,
}: {
  onClose: () => void;
  onSubmit: (reason: ReportReason, description: string) => void;
  loading: boolean;
  error: string;
  success: boolean;
}) {
  const [reason, setReason] = useState<ReportReason>("spam");
  const [description, setDescription] = useState("");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Báo cáo sản phẩm</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        {success ? (
          <div className="mt-6 text-center">
            <p className="text-4xl">✓</p>
            <p className="mt-3 font-semibold text-gray-800">Báo cáo đã được gửi</p>
            <p className="mt-1 text-sm text-gray-500">
              Cảm ơn bạn. Chúng tôi sẽ xem xét báo cáo này.
            </p>
            <button
              onClick={onClose}
              className="mt-5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); onSubmit(reason, description); }}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Lý do báo cáo <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full rounded-lg border px-3 py-2.5 text-sm"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Mô tả thêm
              </label>
              <textarea
                className="w-full rounded-lg border px-3 py-2.5 text-sm"
                placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                disabled={loading}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {loading ? "Đang gửi..." : "Gửi báo cáo"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function StarDisplay({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const cls = size === "lg" ? "text-2xl" : "text-base";
  return (
    <span className={cls}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= Math.round(rating) ? "text-yellow-400" : "text-gray-300"}>
          ★
        </span>
      ))}
    </span>
  );
}

function StarSelector({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          className={`text-3xl leading-none transition ${
            n <= (hover || value) ? "text-yellow-400" : "text-gray-300"
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);

  // Wishlist
  const [wished, setWished] = useState(false);

  // Chat
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  // Order
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Report
  const [showReport, setShowReport] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState(false);

  // Current user (from localStorage)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("user");
    if (raw) {
      try {
        setCurrentUserId(JSON.parse(raw).id ?? null);
      } catch {
        /* empty */
      }
    }
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await getProductById(id as string);
        setProduct(res);
        setWished(isInWishlist(id as string));

        if (res.seller?.id) {
          const [rv, stats] = await Promise.allSettled([
            getSellerReviews(res.seller.id),
            getSellerReviewStats(res.seller.id),
          ]);
          if (rv.status === "fulfilled") setReviews(rv.value);
          if (stats.status === "fulfilled") setReviewStats(stats.value);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchData();
  }, [id]);

  // ── Actions ──────────────────────────────────────────────────────────────

  async function handleChatWithSeller() {
    if (!product) return;
    try {
      setChatError("");
      setChatLoading(true);
      const conversation = await startConversation(product.id);
      router.push(`/chat/${conversation.id}`);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Failed to start conversation");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleOrder() {
    if (!product) return;
    try {
      setOrderError("");
      setOrderLoading(true);
      await createOrder(product.id);
      setOrderSuccess(true);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setOrderLoading(false);
    }
  }

  function handleToggleWishlist() {
    if (!product) return;
    setWished(toggleWishlist(product));
  }

  async function handleSubmitReport(reason: ReportReason, description: string) {
    if (!product) return;
    setReportError("");
    setReportLoading(true);
    try {
      await submitReport(product.id, {
        reason,
        description: description.trim() || undefined,
      });
      setReportSuccess(true);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Report failed");
    } finally {
      setReportLoading(false);
    }
  }

  function closeReportModal() {
    setShowReport(false);
    setReportError("");
    setReportSuccess(false);
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product || reviewRating < 1) return;
    try {
      setReviewError("");
      setReviewLoading(true);
      const newReview = await submitReview(product.id, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
      setReviews((prev) => [newReview, ...prev]);
      setReviewSuccess(true);
      setReviewComment("");
      setReviewRating(5);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Submit review failed");
    } finally {
      setReviewLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-5xl">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="h-96 animate-pulse rounded-2xl bg-white shadow" />
            <div className="space-y-4 rounded-2xl bg-white p-6 shadow">
              <div className="h-7 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-gray-200" />
              <div className="h-8 w-1/3 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-4/6 animate-pulse rounded bg-gray-200" />
              <div className="mt-4 h-12 animate-pulse rounded-lg bg-gray-200" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100 p-8">
        <EmptyState
          icon="🔍"
          title="Không tìm thấy sản phẩm"
          description="Sản phẩm này không tồn tại hoặc đã bị xóa."
          action={{ label: "Xem tất cả sản phẩm", href: "/products" }}
        />
      </main>
    );
  }

  const mainImage = product.images?.[selectedImage]?.imageUrl;
  const isSeller = currentUserId && product.seller?.id === currentUserId;

  const maxCount = reviewStats?.ratingCounts
    ? Math.max(...Object.values(reviewStats.ratingCounts).map(Number), 1)
    : 1;

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl space-y-8">

        {/* ── Product card ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-8 rounded-xl bg-white p-6 shadow md:grid-cols-2">
          {/* Images */}
          <div>
            {mainImage ? (
              <img src={mainImage} alt={product.title} className="h-96 w-full rounded-xl object-cover" />
            ) : (
              <div className="flex h-96 w-full items-center justify-center rounded-xl bg-gray-200 text-gray-400">
                No image
              </div>
            )}
            {product.images && product.images.length > 1 && (
              <div className="mt-4 flex gap-3 flex-wrap">
                {product.images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`rounded-lg border-2 p-1 ${selectedImage === index ? "border-blue-600" : "border-transparent"}`}
                  >
                    <img src={image.imageUrl} alt={product.title} className="h-20 w-20 rounded-md object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-3xl font-bold">{product.title}</h1>
              <button
                type="button"
                onClick={handleToggleWishlist}
                title={wished ? "Remove from wishlist" : "Add to wishlist"}
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-2 border-gray-200 transition hover:border-red-300 hover:bg-red-50"
              >
                <span className={`text-2xl leading-none ${wished ? "text-red-500" : "text-gray-400"}`}>
                  {wished ? "♥" : "♡"}
                </span>
              </button>
            </div>

            <p className="mt-2 text-gray-500">{product.brand}</p>

            <p className="mt-4 text-3xl font-bold text-blue-600">
              {Number(product.price).toLocaleString("vi-VN")} {product.currency}
            </p>
            <p className="mt-2 text-gray-400">{product.condition}</p>

            {product.category && (
              <span className="mt-3 inline-block rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600">
                {product.category.name}
              </span>
            )}

            <p className="mt-6 text-gray-700">{product.description}</p>

            {product.seller && (
              <p className="mt-4 text-sm text-gray-500">
                Seller:{" "}
                <Link
                  href={`/profile/${product.seller.id}`}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  {product.seller.fullName}
                </Link>
              </p>
            )}

            {/* Seller review stats summary */}
            {reviewStats && reviewStats.totalReviews > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <StarDisplay rating={reviewStats.averageRating} />
                <span className="text-sm font-semibold text-gray-700">
                  {reviewStats.averageRating.toFixed(1)}
                </span>
                <span className="text-sm text-gray-400">
                  ({reviewStats.totalReviews} reviews)
                </span>
              </div>
            )}

            {/* Action errors */}
            {chatError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{chatError}</div>
            )}
            {orderError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{orderError}</div>
            )}
            {orderSuccess && (
              <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                Order placed!{" "}
                <a href="/orders/my" className="font-semibold underline">View My Orders</a>
              </div>
            )}

            {/* Buttons */}
            {!isSeller && (
              <div className="mt-5 flex flex-wrap gap-3">
                {!orderSuccess && (
                  <button
                    type="button"
                    onClick={handleOrder}
                    disabled={orderLoading}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {orderLoading ? "Processing..." : "Buy Now"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleChatWithSeller}
                  disabled={chatLoading}
                  className="rounded-lg bg-green-600 px-6 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {chatLoading ? "Starting chat..." : "Chat with seller"}
                </button>
              </div>
            )}

            {/* Report button */}
            {!isSeller && (
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="mt-4 flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors"
              >
                <span>⚑</span>
                <span>Báo cáo sản phẩm</span>
              </button>
            )}

            {/* Tech Specs */}
            {product.techSpecs && (
              <div className="mt-8">
                <h2 className="mb-3 text-xl font-semibold">Tech Specs</h2>
                <ul className="grid grid-cols-1 gap-2 text-sm text-gray-600 md:grid-cols-2">
                  {product.techSpecs.cpu && <li><b>CPU:</b> {product.techSpecs.cpu}</li>}
                  {product.techSpecs.ram && <li><b>RAM:</b> {product.techSpecs.ram}</li>}
                  {product.techSpecs.storage && <li><b>Storage:</b> {product.techSpecs.storage}</li>}
                  {product.techSpecs.gpu && <li><b>GPU:</b> {product.techSpecs.gpu}</li>}
                  {product.techSpecs.screen && <li><b>Screen:</b> {product.techSpecs.screen}</li>}
                  {product.techSpecs.battery && <li><b>Battery:</b> {product.techSpecs.battery}</li>}
                  {product.techSpecs.operatingSystem && <li><b>OS:</b> {product.techSpecs.operatingSystem}</li>}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* ── Reviews section ───────────────────────────────────────────────── */}
        <div className="rounded-xl bg-white p-6 shadow">
          <h2 className="text-2xl font-bold">Seller Reviews</h2>

          {/* Stats */}
          {reviewStats && reviewStats.totalReviews > 0 && (
            <div className="mt-4 flex flex-col gap-4 md:flex-row">
              {/* Average */}
              <div className="flex flex-col items-center justify-center rounded-xl bg-gray-50 px-8 py-6">
                <span className="text-5xl font-bold text-gray-900">
                  {reviewStats.averageRating.toFixed(1)}
                </span>
                <StarDisplay rating={reviewStats.averageRating} size="lg" />
                <span className="mt-1 text-sm text-gray-500">{reviewStats.totalReviews} reviews</span>
              </div>

              {/* Distribution bars */}
              {reviewStats.ratingCounts && (
                <div className="flex-1 space-y-2 py-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewStats.ratingCounts?.[String(star)] ?? 0;
                    const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-sm">
                        <span className="w-6 text-right font-medium">{star}★</span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-3 rounded-full bg-yellow-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-gray-500">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Review form */}
          {!isSeller && currentUserId && (
            <div className="mt-6 rounded-xl border border-gray-200 p-5">
              <h3 className="mb-3 font-semibold text-gray-800">Write a Review</h3>

              {reviewSuccess ? (
                <p className="text-sm text-green-600">✓ Your review has been submitted. Thank you!</p>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-3">
                  <StarSelector value={reviewRating} onChange={setReviewRating} />

                  <textarea
                    className="w-full rounded-lg border px-4 py-3 text-sm"
                    placeholder="Share your experience with this seller... (optional)"
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />

                  {reviewError && (
                    <p className="text-sm text-red-600">{reviewError}</p>
                  )}

                  <button
                    disabled={reviewLoading || reviewRating < 1}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {reviewLoading ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Reviews list */}
          {reviews.length === 0 ? (
            <div className="mt-6">
              <EmptyState icon="⭐" title="Người bán chưa có đánh giá nào" />
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {r.reviewer?.fullName?.[0] ?? "?"}
                      </div>
                      <span className="font-semibold text-gray-800">{r.reviewer?.fullName ?? "Anonymous"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StarDisplay rating={r.rating} />
                      <span className="text-xs text-gray-400">
                        {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                    </div>
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm text-gray-600">{r.comment}</p>
                  )}
                  {r.product && (
                    <p className="mt-1 text-xs text-gray-400">Product: {r.product.title}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {showReport && (
        <ReportModal
          onClose={closeReportModal}
          onSubmit={handleSubmitReport}
          loading={reportLoading}
          error={reportError}
          success={reportSuccess}
        />
      )}
    </main>
  );
}
