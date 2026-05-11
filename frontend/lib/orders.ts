import { apiFetch } from "./api";
import type { Order, MyOrdersResponse } from "../types/order";

export function createOrder(productId: string) {
  return apiFetch<Order>(`/orders/products/${productId}`, { method: "POST" });
}

export function getMyOrders() {
  return apiFetch<MyOrdersResponse>("/orders/my");
}

export function confirmOrder(id: string) {
  return apiFetch<Order>(`/orders/${id}/confirm`, { method: "PATCH" });
}

export function completeOrder(id: string) {
  return apiFetch<Order>(`/orders/${id}/complete`, { method: "PATCH" });
}

export function cancelOrder(id: string) {
  return apiFetch<Order>(`/orders/${id}/cancel`, { method: "PATCH" });
}

export function payOrder(id: string) {
  return apiFetch<Order>(`/orders/${id}/pay`, { method: "PATCH" });
}
