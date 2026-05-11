import { apiFetch } from "./api";
import type { Message, MessageListResponse } from "../types/message";

export function getMessages(conversationId: string) {
  return apiFetch<MessageListResponse>(
    `/conversations/${conversationId}/messages?page=1&limit=50`,
  );
}

export function sendMessage(conversationId: string, content: string) {
  return apiFetch<Message>(`/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export function markMessagesAsRead(conversationId: string) {
  return apiFetch<{ message: string }>(
    `/conversations/${conversationId}/messages/read`,
    {
      method: "PATCH",
    },
  );
}