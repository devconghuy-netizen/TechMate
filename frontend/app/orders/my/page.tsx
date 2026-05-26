"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import {
  getMyOrders,
  confirmOrder,
  completeOrder,
  cancelOrder,
  payOrder,
} from "../../../lib/orders";
import type { Order, OrderStatus } from "../../../types/order";
import { requireAuth } from "../../../lib/requireAuth";
import { SkeletonOrderCard } from "../../../components/Skeleton";
import { useLanguage } from "../../../contexts/LanguageContext";

/* ------------------------------------------------------------------ */
/*  Constants                                                           */
/* ------------------------------------------------------------------ */

const VIET_BANK_NAMES: Record<string, string> = {
  vcb: "Vietcombank",
  bidv: "BIDV",
  vietinbank: "VietinBank",
  agribank: "Agribank",
  acb: "ACB",
  mb: "MBBank",
  techcombank: "Techcombank",
  tpbank: "TPBank",
  vpbank: "VPBank",
  ocb: "OCB",
  msb: "MSB",
  hdbank: "HDBank",
  sacombank: "Sacombank",
  vib: "VIB",
  shb: "SHB",
  scb: "SCB",
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  paid: "bg-blue-100 text-blue-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

// STATUS_LABEL is now dynamic via useLanguage — see each component

const STATUS_STEPS: OrderStatus[] = ["pending", "paid", "confirmed", "completed"];

type Tab = "purchases" | "sales";

/* ------------------------------------------------------------------ */
/*  Sub-components                                                      */
/* ------------------------------------------------------------------ */

function OrderProgress({ status }: { status: OrderStatus }) {
  const { t } = useLanguage();
  if (status === "cancelled") {
    return (
      <p className="mt-1.5 text-xs font-medium text-red-500">{t.orders.statusCancelled}</p>
    );
  }
  const currentIdx = STATUS_STEPS.indexOf(status);
  const stepLabels = [t.orders.stepOrdered, t.orders.stepPaid, t.orders.stepConfirmed, t.orders.stepCompleted];
  return (
    <div className="mt-2 flex items-center gap-0">
      {STATUS_STEPS.map((s, i) => (
        <Fragment key={s}>
          <div className="flex flex-col items-center">
            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                i <= currentIdx
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-400"
              }`}
            >
              {i < currentIdx ? "✓" : i + 1}
            </div>
            <span className={`mt-0.5 text-[10px] whitespace-nowrap ${i <= currentIdx ? "text-blue-600 font-medium" : "text-gray-400"}`}>
              {stepLabels[i]}
            </span>
          </div>
          {i < STATUS_STEPS.length - 1 && (
            <div className={`mb-3 h-0.5 w-8 flex-shrink-0 ${i < currentIdx ? "bg-blue-600" : "bg-gray-200"}`} />
          )}
        </Fragment>
      ))}
    </div>
  );
}

function SellerPaymentInfo({
  seller,
  productTitle,
}: {
  seller: Order["seller"];
  productTitle?: string;
}) {
  const { t } = useLanguage();
  if (!seller) return null;
  const hasBank = !!(seller.bankAccountNumber && seller.bankId);
  const hasMomo = !!seller.momoPhone;
  if (!hasBank && !hasMomo) {
    return (
      <p className="mt-2 text-xs italic text-gray-400">
        {t.orders.paymentInfo}
      </p>
    );
  }

  const bankName = seller.bankId ? (VIET_BANK_NAMES[seller.bankId] ?? seller.bankId) : "";
  const qrUrl = hasBank
    ? `https://img.vietqr.io/image/${seller.bankId}-${seller.bankAccountNumber}-compact2.png?amount=&addInfo=${encodeURIComponent(productTitle ?? "")}&accountName=${encodeURIComponent(seller.bankAccountName ?? seller.fullName)}`
    : null;

  return (
    <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
      <p className="mb-2 text-xs font-bold text-blue-800">
        {t.orders.paymentInfo} — {t.orders.seller}
      </p>
      {hasBank && (
        <div className="flex items-start gap-3">
          <div className="flex-1 space-y-0.5 text-xs text-gray-700">
            <p>
              <span className="font-semibold">{t.orders.bankName}:</span> {bankName}
            </p>
            <p>
              <span className="font-semibold">{t.orders.accountNumber}:</span>{" "}
              <span className="font-mono tracking-wide">{seller.bankAccountNumber}</span>
            </p>
            <p>
              <span className="font-semibold">{t.orders.accountHolder}:</span>{" "}
              {seller.bankAccountName || seller.fullName}
            </p>
          </div>
          {qrUrl && (
            <img
              src={qrUrl}
              alt="QR thanh toán"
              className="h-24 w-24 flex-shrink-0 rounded-lg border border-blue-200 bg-white object-contain"
            />
          )}
        </div>
      )}
      {hasMomo && (
        <div className="mt-2 flex items-center gap-2 text-xs text-gray-700">
          <span className="font-semibold">{t.orders.momoNumber}:</span>
          <span className="font-mono">{seller.momoPhone}</span>
        </div>
      )}
    </div>
  );
}

function BuyerInfo({ buyer }: { buyer: Order["buyer"] }) {
  const { t } = useLanguage();
  if (!buyer) return null;
  return (
    <div className="mt-2 rounded-lg border border-gray-100 bg-gray-50 p-3">
      <p className="mb-1.5 text-xs font-bold text-gray-700">{t.orders.buyer}</p>
      <div className="space-y-0.5 text-xs text-gray-600">
        <p>
          <span className="font-semibold">{t.auth.fullName}:</span> {buyer.fullName}
        </p>
        {buyer.phone && (
          <p>
            <span className="font-semibold">{t.profile.phone}:</span> {buyer.phone}
          </p>
        )}
        {buyer.email && (
          <p>
            <span className="font-semibold">{t.auth.email}:</span> {buyer.email}
          </p>
        )}
      </div>
    </div>
  );
}

function OrderCard({
  order,
  role,
  onAction,
}: {
  order: Order;
  role: "buyer" | "seller";
  onAction: (id: string, action: string) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [showPayment, setShowPayment] = useState(false);

  const statusLabel: Record<OrderStatus, string> = {
    pending: t.orders.statusPending,
    paid: t.orders.statusPaid,
    confirmed: t.orders.statusConfirmed,
    completed: t.orders.statusCompleted,
    cancelled: t.orders.statusCancelled,
  };

  async function act(action: string) {
    setBusy(action);
    setErr("");
    try {
      await onAction(order.id, action);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.common.failed);
    } finally {
      setBusy(null);
    }
  }

  const status = order.status as OrderStatus;
  const primaryImage = order.product?.images?.find((img) => img.isPrimary) ?? order.product?.images?.[0];
  const thumb = primaryImage?.imageUrl;

  const isBuyer = role === "buyer";
  const isSeller = role === "seller";

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow">
      {/* Top row */}
      <div className="flex gap-4 p-4">
        {/* Thumbnail */}
        <Link href={`/products/${order.productId}`} className="flex-shrink-0">
          {thumb ? (
            <img
              src={thumb}
              alt={order.product?.title}
              className="h-20 w-20 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-gray-200 text-xs text-gray-400">
              {t.common.noImage}
            </div>
          )}
        </Link>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={`/products/${order.productId}`}
                className="line-clamp-1 font-semibold text-gray-900 hover:underline"
              >
                {order.product?.title ?? t.admin.product}
              </Link>
              {order.product?.brand && (
                <p className="text-xs text-gray-500">{order.product.brand}</p>
              )}
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}
            >
              {statusLabel[status]}
            </span>
          </div>

          <p className="mt-1 text-lg font-bold text-blue-600">
            {Number(order.price).toLocaleString("vi-VN")} {order.currency}
          </p>

          {/* Parties */}
          <div className="mt-1 space-y-0.5 text-xs text-gray-500">
            {isBuyer && order.seller && (
              <p>
                <span className="font-medium text-gray-600">{t.orders.seller}:</span>{" "}
                {order.seller.fullName}
                {order.seller.phone && ` · ${order.seller.phone}`}
              </p>
            )}
            {isSeller && order.buyer && (
              <p>
                <span className="font-medium text-gray-600">{t.orders.buyer}:</span>{" "}
                {order.buyer.fullName}
              </p>
            )}
            <p>
              <span className="font-medium text-gray-600">{t.orders.orderedAt}:</span>{" "}
              {new Date(order.createdAt).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            {order.note && (
              <p>
                <span className="font-medium text-gray-600">{t.orders.note}:</span> {order.note}
              </p>
            )}
          </div>

          {/* Progress */}
          <OrderProgress status={status} />
        </div>
      </div>

      {/* Details section */}
      <div className="border-t px-4 pb-4">
        {/* Buyer: show seller payment info */}
        {isBuyer && (
          <>
            {(status === "pending" || status === "paid") && (
              <button
                onClick={() => setShowPayment((v) => !v)}
                className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                <span>{showPayment ? "▲" : "▼"}</span>
                {showPayment ? t.orders.hidePaymentInfo : t.orders.showPaymentInfo}
              </button>
            )}
            {(showPayment || status === "pending") && (
              <SellerPaymentInfo
                seller={order.seller}
                productTitle={order.product?.title}
              />
            )}
          </>
        )}

        {/* Seller: show buyer info */}
        {isSeller && status === "paid" && (
          <BuyerInfo buyer={order.buyer} />
        )}

        {/* Action buttons */}
        <div className="mt-3 flex flex-wrap gap-2">
          {/* Buyer actions */}
          {isBuyer && status === "pending" && (
            <>
              <button
                disabled={!!busy}
                onClick={() => act("pay")}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {busy === "pay" ? t.orders.processing : t.orders.confirmTransfer}
              </button>
              <button
                disabled={!!busy}
                onClick={() => act("cancel")}
                className="rounded-lg border px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                {busy === "cancel" ? t.orders.cancelling : t.orders.cancel}
              </button>
            </>
          )}
          {isBuyer && status === "paid" && (
            <button
              disabled={!!busy}
              onClick={() => act("cancel")}
              className="rounded-lg border px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {busy === "cancel" ? t.orders.cancelling : t.orders.cancel}
            </button>
          )}
          {isBuyer && status === "confirmed" && (
            <button
              disabled={!!busy}
              onClick={() => act("complete")}
              className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
            >
              {busy === "complete" ? t.orders.processing : t.orders.confirmReceived}
            </button>
          )}

          {/* Seller actions */}
          {isSeller && status === "paid" && (
            <>
              <button
                disabled={!!busy}
                onClick={() => act("confirm")}
                className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {busy === "confirm" ? t.orders.confirming : t.orders.confirmMoneyReceived}
              </button>
              <button
                disabled={!!busy}
                onClick={() => act("cancel")}
                className="rounded-lg border px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                {busy === "cancel" ? t.orders.rejecting : t.orders.rejectOrder}
              </button>
            </>
          )}
          {isSeller && status === "pending" && (
            <button
              disabled={!!busy}
              onClick={() => act("cancel")}
              className="rounded-lg border px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {busy === "cancel" ? t.orders.cancelling : t.orders.rejectOrder}
            </button>
          )}
        </div>

        {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                                */
/* ------------------------------------------------------------------ */

export default function MyOrdersPage() {
  const { t } = useLanguage();
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<Tab>("purchases");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requireAuth()) return;
    getMyOrders()
      .then((res) => {
        setBuyerOrders(res.buyerOrders ?? []);
        setSellerOrders(res.sellerOrders ?? []);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : t.orders.failedToLoad)
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleAction(orderId: string, action: string) {
    let updated: Order;
    if (action === "confirm") updated = await confirmOrder(orderId);
    else if (action === "complete") updated = await completeOrder(orderId);
    else if (action === "pay") updated = await payOrder(orderId);
    else updated = await cancelOrder(orderId);

    setBuyerOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    setSellerOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-3xl">
          <div className="h-9 w-44 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 h-12 w-64 animate-pulse rounded-xl bg-white shadow" />
          <div className="mt-4 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonOrderCard key={i} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  const active = tab === "purchases" ? buyerOrders : sellerOrders;
  const role: "buyer" | "seller" = tab === "purchases" ? "buyer" : "seller";

  const pendingBuyer = buyerOrders.filter((o) => o.status === "pending").length;
  const pendingSeller = sellerOrders.filter((o) => o.status === "paid").length;

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-gray-900">{t.orders.title}</h1>
        <p className="mt-1 text-sm text-gray-500">{t.orders.subtitle}</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="mt-6 flex gap-1 rounded-xl bg-white p-1 shadow w-fit">
          {(["purchases", "sales"] as Tab[]).map((tabKey) => {
            const badge = tabKey === "purchases" ? pendingBuyer : pendingSeller;
            return (
              <button
                key={tabKey}
                onClick={() => setTab(tabKey)}
                className={`relative rounded-lg px-5 py-2 text-sm font-semibold transition ${
                  tab === tabKey
                    ? "bg-blue-600 text-white shadow"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tabKey === "purchases"
                  ? `${t.orders.purchases} (${buyerOrders.length})`
                  : `${t.orders.sales} (${sellerOrders.length})`}
                {badge > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Status guide */}
        {tab === "purchases" && pendingBuyer > 0 && (
          <div className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-2.5 text-xs text-yellow-800">
            {t.orders.youHave} <strong>{pendingBuyer}</strong> {t.orders.pendingPaymentNotice}
          </div>
        )}
        {tab === "sales" && pendingSeller > 0 && (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-800">
            {t.orders.youHave} <strong>{pendingSeller}</strong> {t.orders.pendingConfirmNotice}
          </div>
        )}

        {/* Order list */}
        {active.length === 0 ? (
          <div className="mt-6 rounded-xl bg-white p-10 text-center shadow">
            <p className="text-gray-500">
              {tab === "purchases" ? t.orders.noPurchases : t.orders.noSales}
            </p>
            {tab === "purchases" && (
              <Link
                href="/products"
                className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {t.orders.exploreProducts}
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                role={role}
                onAction={handleAction}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
