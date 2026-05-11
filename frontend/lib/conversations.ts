import { apiFetch } from "./api";
import type { Conversation } from "../types/conversation";

export function startConversation(productId: string) {
  return apiFetch<Conversation>("/conversations/start", {
    method: "POST",
    body: JSON.stringify({ productId }),
  });
}

export function getMyConversations() {
  return apiFetch<Conversation[]>("/conversations");
}

export function getConversationById(id: string) {
  return apiFetch<Conversation>(`/conversations/${id}`);
}