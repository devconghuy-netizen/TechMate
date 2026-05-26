import { apiFetch } from "./api";
import type { ProductListResponse } from "../types/product";

export type DashboardStats = {
  // Users
  totalUsers: number;
  verifiedUsers: number;
  // Products
  totalProducts: number;
  activeProducts: number;
  pendingProducts: number;
  hiddenProducts: number;
  soldProducts: number;
  rejectedProducts: number;
  // Orders
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  ordersByStatus: Record<string, number>;
  // Reports
  totalReports: number;
  pendingReports: number;
  // Misc
  totalCategories: number;
  totalConversations: number;
  totalMessages: number;
};

export function getAdminProducts(query = "?page=1&limit=10") {
  return apiFetch<ProductListResponse>(`/admin/products${query}`);
}

export function approveProduct(id: string) {
  return apiFetch(`/admin/products/${id}/approve`, { method: "PATCH" });
}

export function rejectProduct(id: string) {
  return apiFetch(`/admin/products/${id}/reject`, { method: "PATCH" });
}

export function hideProduct(id: string) {
  return apiFetch(`/admin/products/${id}/hide`, { method: "PATCH" });
}

export function getDashboardStats() {
  return apiFetch<DashboardStats>("/admin/dashboard/stats");
}