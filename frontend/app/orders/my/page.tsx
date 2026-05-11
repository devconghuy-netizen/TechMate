"use client";

import { useEffect, useState } from "react";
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

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  paid: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  paid: "Paid",
  completed: "Completed",
  cancelled: "Cancelled",
};

type Tab = "purchases" | "sales";

function OrderCard({
  order,
  role,
  onAction,
}: {
  order: Order;
  role: "buyer" | "seller";
  onAction: (id: string, action: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function act(action: string) {
    setBusy(action);
    setErr("");
    try {
      await onAction(order.id, action);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  }

  const status = order.status as OrderStatus;
  const thumb = order.product?.images?.[0]?.imageUrl;

  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <div className="flex gap-4">
        {/* Product thumbnail */}
        <Link href={`/products/${order.productId}`} className="flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt={order.product?.title} className="h-20 w-20 rounded-lg object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-gray-200 text-xs text-gray-400">
              No img
            </div>
          )}
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link href={`/products/${order.productId}`} className="font-semibold text-gray-900 hover:underline line-clamp-1">
                {order.product?.title ?? "Product"}
              </Link>
              <p className="text-sm text-gray-500">{order.product?.brand}</p>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}>
              {STATUS_LABEL[status]}
            </span>
          </div>

          <p className="mt-1 font-bold text-blue-600">
            {Number(order.price).toLocaleString("vi-VN")} {order.currency}
          </p>

          <div className="mt-1 text-xs text-gray-400">
            {role === "buyer" && order.seller && (
              <span>Seller: {order.seller.fullName}</span>
            )}
            {role === "seller" && order.buyer && (
              <span>Buyer: {order.buyer.fullName}</span>
            )}
            <span className="ml-3">
              {new Date(order.createdAt).toLocaleDateString("vi-VN")}
            </span>
          </div>

          {/* Action buttons */}
          <div className="mt-3 flex flex-wrap gap-2">
            {role === "buyer" && status === "confirmed" && (
              <button
                disabled={!!busy}
                onClick={() => act("pay")}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {busy === "pay" ? "Processing..." : "Pay Now"}
              </button>
            )}
            {role === "buyer" && (status === "pending" || status === "confirmed") && (
              <button
                disabled={!!busy}
                onClick={() => act("cancel")}
                className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-60"
              >
                {busy === "cancel" ? "Cancelling..." : "Cancel"}
              </button>
            )}
            {role === "seller" && status === "pending" && (
              <>
                <button
                  disabled={!!busy}
                  onClick={() => act("confirm")}
                  className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {busy === "confirm" ? "Confirming..." : "Confirm"}
                </button>
                <button
                  disabled={!!busy}
                  onClick={() => act("cancel")}
                  className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-60"
                >
                  {busy === "cancel" ? "Rejecting..." : "Reject"}
                </button>
              </>
            )}
            {role === "seller" && status === "paid" && (
              <button
                disabled={!!busy}
                onClick={() => act("complete")}
                className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {busy === "complete" ? "Completing..." : "Mark Complete"}
              </button>
            )}
          </div>

          {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
        </div>
      </div>
    </div>
  );
}

export default function MyOrdersPage() {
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
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load orders"))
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
        <div className="mx-auto max-w-4xl">
          <div className="h-9 w-36 animate-pulse rounded bg-gray-300" />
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

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold">My Orders</h1>
        <p className="mt-1 text-gray-500">Track your purchases and sales</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">{error}</div>
        )}

        {/* Tabs */}
        <div className="mt-6 flex gap-1 rounded-xl bg-white p-1 shadow w-fit">
          {(["purchases", "sales"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                tab === t
                  ? "bg-blue-600 text-white shadow"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t === "purchases"
                ? `Purchases (${buyerOrders.length})`
                : `Sales (${sellerOrders.length})`}
            </button>
          ))}
        </div>

        {/* Orders list */}
        {active.length === 0 ? (
          <div className="mt-6 rounded-xl bg-white p-10 text-center shadow">
            <p className="text-gray-500">
              {tab === "purchases"
                ? "You haven't made any purchases yet."
                : "You haven't received any orders yet."}
            </p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                role={tab === "purchases" ? "buyer" : "seller"}
                onAction={handleAction}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
