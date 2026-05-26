import { apiFetch } from "./api";
import type { PaginationMeta } from "../types/product";

export type ReportReason = "spam" | "fraud" | "inappropriate" | "other";

export type ReportStatus = "pending" | "reviewed" | "dismissed";

export type ReportPayload = {
  reason: ReportReason;
  description?: string;
};

export type AdminReport = {
  id: string;
  productId: string;
  reporterId: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: string;
  notifiedAt?: string | null;
  product?: { id: string; title: string };
  reporter?: { id: string; fullName: string };
};

export type AdminReportListResponse = {
  data: AdminReport[];
  meta: PaginationMeta;
};

export function submitReport(productId: string, payload: ReportPayload) {
  return apiFetch(`/reports/products/${productId}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAdminReports(query = "?page=1&limit=10") {
  return apiFetch<AdminReportListResponse>(`/reports/admin${query}`);
}

export function reviewReport(id: string) {
  return apiFetch(`/reports/admin/${id}/review`, { method: "PATCH" });
}

export function dismissReport(id: string) {
  return apiFetch(`/reports/admin/${id}/dismiss`, { method: "PATCH" });
}

export function sendReportNotification(id: string, message: string) {
  return apiFetch(`/reports/admin/${id}/notify`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}
