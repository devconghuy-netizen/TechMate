import { apiFetch } from "./api";
import type { PaginationMeta } from "../types/product";

export type UnreadCountResponse = {
  count: number;
};

export type Notification = {
  id: string;
  userId: string;
  type: string;
  title?: string;
  body?: string;
  message?: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
};

export type NotificationListResponse = {
  data: Notification[];
  meta: PaginationMeta;
};

export function getUnreadCount() {
  return apiFetch<UnreadCountResponse>("/notifications/unread-count");
}

export function getNotifications(query = "?page=1&limit=15") {
  return apiFetch<NotificationListResponse>(`/notifications${query}`);
}

export function markNotificationAsRead(id: string) {
  return apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
}

export function markAllNotificationsAsRead() {
  return apiFetch<{ message: string }>("/notifications/read-all", {
    method: "PATCH",
  });
}