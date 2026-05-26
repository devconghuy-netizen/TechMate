"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getProductById, calcDiscountedPrice } from "../../../lib/products";
import { startConversation } from "../../../lib/conversations";
import { createOrder } from "../../../lib/orders";
import { submitReview, getProductReviews, getProductReviewStats } from "../../../lib/reviews";
import { toggleWishlist, isInWishlist } from "../../../lib/wishlist";
import { submitReport } from "../../../lib/reports";
import type { ReportReason } from "../../../lib/reports";
import type { Product } from "../../../types/product";
import type { Review, ReviewStats } from "../../../types/review";
import { EmptyState } from "../../../components/EmptyState";

const VIET_BANK_NAMES: Record<string, string> = {
  "970436": "Vietcombank",
  "970418": "BIDV",
  "970405": "Agribank",
  "970407": "Techcombank",
  "970422": "MB Bank",
  "970416": "ACB",
  "970432": "VPBank",
  "970423": "TPBank",
  "970403": "Sacombank",
  "970415": "VietinBank",
  "970443": "SHB",
  "970426": "MSB",
  "970448": "OCB",
  "970437": "HDBank",
  "970441": "VIB",
  "970440": "SeABank",
};

function PaymentModal({
  product,
  onClose,
  onConfirm,
  loading,
}: {
  product: import("../../../types/product").Product;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  const seller = product.seller;
  const hasBankInfo = seller?.bankId && seller?.bankAccountNumber;
  const hasMomo = !!seller?.momoPhone;

  const vietqrUrl = hasBankInfo
    ? `https://img.vietqr.io/image/${seller!.bankId}-${seller!.bankAccountNumber}-compact2.png?amount=${product.price}&addInfo=${encodeURIComponent(`Thanh toan ${product.title}`)}&accountName=${encodeURIComponent(seller!.bankAccountName ?? "")}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between bg-blue-600 px-6 py-4">
          <h2 className="text-lg font-bold text-white">Xác nhận mua hàng</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/20 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto p-6 space-y-5">
          {/* Product summary */}
          <div className="flex gap-4 rounded-xl bg-gray-50 p-4">
            {product.images?.[0]?.imageUrl && (
              <img
                src={product.images[0].imageUrl}
                alt={product.title}
                className="h-20 w-20 rounded-lg object-cover shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 line-clamp-2">{product.title}</p>
              {product.brand && <p className="text-sm text-gray-500 mt-0.5">{product.brand}</p>}
              <p className="mt-2 text-xl font-bold text-blue-600">
                {Number(product.price).toLocaleString("vi-VN")} {product.currency}
              </p>
            </div>
          </div>

          {/* Seller info */}
          {seller && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-4">
              {seller.avatarUrl ? (
                <img src={seller.avatarUrl} alt={seller.fullName} className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-base font-bold text-blue-700">
                  {seller.fullName?.[0] ?? "?"}
                </div>
              )}
              <div>
                <p className="text-xs text-gray-500">Người bán</p>
                <p className="font-semibold text-gray-800">{seller.fullName}</p>
              </div>
            </div>
          )}

          {/* Payment methods */}
          {(hasBankInfo || hasMomo) ? (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-gray-700">Thông tin thanh toán của người bán:</p>

              {/* Bank QR */}
              {hasBankInfo && vietqrUrl && (
                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">🏦</span>
                    <span className="font-semibold text-gray-800">
                      {VIET_BANK_NAMES[seller!.bankId!] ?? seller!.bankId}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                    <img
                      src={vietqrUrl}
                      alt="QR ngân hàng"
                      className="h-48 w-48 rounded-lg border object-contain"
                    />
                    <div className="text-sm space-y-1">
                      <p><span className="text-gray-500">Số TK:</span> <span className="font-mono font-semibold">{seller!.bankAccountNumber}</span></p>
                      {seller!.bankAccountName && (
                        <p><span className="text-gray-500">Chủ TK:</span> <span className="font-semibold">{seller!.bankAccountName}</span></p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">Nội dung CK: Thanh toan {product.title}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* MoMo */}
              {hasMomo && (
                <div className="rounded-xl border border-pink-200 bg-pink-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">💜</span>
                    <span className="font-semibold text-pink-700">MoMo</span>
                  </div>
                  <p className="text-sm text-gray-700">
                    Số điện thoại MoMo:{" "}
                    <span className="font-mono font-bold text-pink-700 text-base">{seller!.momoPhone}</span>
                  </p>
                  <p className="mt-1 text-xs text-gray-500">Mở app MoMo, chọn Chuyển tiền và nhập số trên.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-yellow-50 border border-yellow-200 p-4 text-sm text-yellow-800">
              Người bán chưa cập nhật thông tin thanh toán. Vui lòng liên hệ qua Chat để thỏa thuận.
            </div>
          )}

          {/* Note */}
          <p className="text-xs text-gray-400 text-center">
            Sau khi chuyển khoản, nhấn "Xác nhận đặt hàng" để thông báo cho người bán.
          </p>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Đang xử lý..." : "Xác nhận đặt hàng"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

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

export default function ProductDetailClient() {
  const { id } = useParams();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);

  // Wishlist
  const [wished, setWished] = useState(false);

  // Chat
  const [chatLoading, setChatLoading] = useState(false);

  // Order
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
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

  // Keyboard navigation for image slider
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!product?.images?.length) return;
      if (e.key === "ArrowLeft") setSelectedImage((i) => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setSelectedImage((i) => Math.min(product.images!.length - 1, i + 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product]);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await getProductById(id as string);
        setProduct(res);
        setWished(isInWishlist(id as string));

        const [rv, stats] = await Promise.allSettled([
          getProductReviews(id as string),
          getProductReviewStats(id as string),
        ]);
        if (rv.status === "fulfilled") setReviews(rv.value);
        if (stats.status === "fulfilled") setReviewStats(stats.value);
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
      setChatLoading(true);
      const conversation = await startConversation(product.id);
      router.push(`/chat/${conversation.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể bắt đầu cuộc trò chuyện");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleOrder() {
    if (!product) return;
    try {
      setOrderLoading(true);
      await createOrder(product.id);
      setOrderSuccess(true);
      setShowPaymentModal(false);
      toast.success("Đặt hàng thành công!", {
        description: "Xem đơn hàng của bạn trong phần Đơn hàng.",
        action: { label: "Xem đơn hàng", onClick: () => router.push("/orders/my") },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Đặt hàng thất bại");
    } finally {
      setOrderLoading(false);
    }
  }

  function handleToggleWishlist() {
    if (!product) return;
    const isNow = toggleWishlist(product);
    setWished(isNow);
    toast.success(isNow ? "Đã thêm vào danh sách yêu thích" : "Đã xóa khỏi danh sách yêu thích");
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
      setReviewLoading(true);
      const newReview = await submitReview(product.id, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
      setReviews((prev) => [newReview, ...prev]);
      setReviewSuccess(true);
      setReviewComment("");
      setReviewRating(5);
      toast.success("Đánh giá đã được gửi. Cảm ơn bạn!");

      // Cập nhật stats (điểm TB + distribution bars) sau khi review mới được thêm
      getProductReviewStats(product.id)
        .then(setReviewStats)
        .catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gửi đánh giá thất bại");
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
            {/* Main image with prev/next arrows */}
            <div className="relative h-96 w-full overflow-hidden rounded-xl bg-gray-200 group">
              {mainImage ? (
                <Image
                  src={mainImage}
                  alt={product.title}
                  fill
                  className="object-cover transition-opacity duration-200"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-gray-400">No image</div>
              )}

              {/* Prev arrow */}
              {product.images && product.images.length > 1 && selectedImage > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedImage((i) => i - 1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
                >
                  ‹
                </button>
              )}

              {/* Next arrow */}
              {product.images && product.images.length > 1 && selectedImage < product.images.length - 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedImage((i) => i + 1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
                >
                  ›
                </button>
              )}

              {/* Image counter */}
              {product.images && product.images.length > 1 && (
                <div className="absolute bottom-3 right-3 rounded-full bg-black/40 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {selectedImage + 1} / {product.images.length}
                </div>
              )}
            </div>

            {/* Thumbnail strip */}
            {product.images && product.images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {product.images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`shrink-0 rounded-lg border-2 p-0.5 transition ${
                      selectedImage === index ? "border-blue-600" : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    <div className="relative h-16 w-16 overflow-hidden rounded-md">
                      <Image src={image.imageUrl} alt={product.title} fill className="object-cover" sizes="64px" />
                    </div>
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

            {/* Price block */}
            {(() => {
              const discounted = calcDiscountedPrice(Number(product.price), product.discountPercent);
              return (
                <div className="mt-4">
                  {discounted ? (
                    <>
                      <p className="text-3xl font-bold text-blue-600">
                        {discounted.toLocaleString("vi-VN")} {product.currency}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <p className="text-lg text-gray-400 line-through">
                          {Number(product.price).toLocaleString("vi-VN")} {product.currency}
                        </p>
                        <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-sm font-bold text-white">
                          -{product.discountPercent}%
                        </span>
                      </div>
                      {product.discountCondition && (
                        <p className="mt-1 text-sm text-orange-600">
                          Điều kiện: {product.discountCondition}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-3xl font-bold text-blue-600">
                      {Number(product.price).toLocaleString("vi-VN")} {product.currency}
                    </p>
                  )}
                </div>
              );
            })()}
            <div className="mt-2 flex items-center gap-3">
              <p className="text-gray-400">{product.condition}</p>
              {product.orderCount !== undefined && product.orderCount > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-600">
                  <span>🛒</span>
                  {product.orderCount} người đã mua
                </span>
              )}
            </div>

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

            {/* Buttons — seller vs buyer view */}
            {isSeller ? (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-sm font-semibold text-blue-800">Đây là sản phẩm của bạn</p>
                <p className="mt-0.5 text-xs text-blue-600">
                  Người mua sẽ thấy nút Mua ngay và Chat tại đây.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/products/${product.id}/edit`}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Chỉnh sửa sản phẩm
                  </Link>
                  <Link
                    href="/products/my"
                    className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 border border-blue-300 hover:bg-blue-50"
                  >
                    Quản lý sản phẩm
                  </Link>
                </div>
                {product.status && product.status !== "active" && (
                  <p className="mt-2 text-xs text-amber-600">
                    Trạng thái: <span className="font-semibold capitalize">{product.status}</span>
                    {product.status === "pending" && " — đang chờ duyệt"}
                    {product.status === "hidden" && " — đang ẩn"}
                    {product.status === "rejected" && " — đã bị từ chối"}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap gap-3">
                {!orderSuccess && (
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700"
                  >
                    Mua ngay
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleChatWithSeller}
                  disabled={chatLoading}
                  className="rounded-lg bg-green-600 px-6 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {chatLoading ? "Đang kết nối..." : "Chat với người bán"}
                </button>
              </div>
            )}

            {/* Report button — chỉ hiện với buyer */}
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
          <h2 className="text-2xl font-bold">Đánh giá người bán</h2>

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
          {isSeller ? (
            <div className="mt-6 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-center text-sm text-gray-400">
              Người mua sau khi đặt hàng sẽ có thể gửi đánh giá cho bạn tại đây.
            </div>
          ) : currentUserId ? (
            <div className="mt-6 rounded-xl border border-gray-200 p-5">
              <h3 className="mb-3 font-semibold text-gray-800">Viết đánh giá</h3>

              {reviewSuccess ? (
                <p className="text-sm text-green-600">✓ Đánh giá đã được gửi. Cảm ơn bạn!</p>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-3">
                  <StarSelector value={reviewRating} onChange={setReviewRating} />

                  <textarea
                    className="w-full rounded-lg border px-4 py-3 text-sm"
                    placeholder="Chia sẻ trải nghiệm của bạn với người bán... (tùy chọn)"
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />

                  <button
                    disabled={reviewLoading || reviewRating < 1}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {reviewLoading ? "Đang gửi..." : "Gửi đánh giá"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <p className="mt-6 text-sm text-gray-400">
              <Link href="/login" className="text-blue-600 hover:underline">Đăng nhập</Link> để gửi đánh giá.
            </p>
          )}

          {/* Reviews list */}
          {reviews.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon="⭐"
                title="Chưa có đánh giá nào"
                description={isSeller ? undefined : "Hãy là người đầu tiên đánh giá người bán này."}
              />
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

      {showPaymentModal && product && (
        <PaymentModal
          product={product}
          onClose={() => setShowPaymentModal(false)}
          onConfirm={handleOrder}
          loading={orderLoading}
        />
      )}
    </main>
  );
}
