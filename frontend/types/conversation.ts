import type { Product } from "./product";

export type ConversationUser = {
  id: string;
  email?: string;
  fullName: string;
  avatarUrl?: string | null;
  role?: "USER" | "ADMIN";
};

export type ConversationParticipant = {
  id?: string;
  conversationId: string;
  userId: string;
  user?: ConversationUser;
};

export type Conversation = {
  id: string;
  productId: string;
  product?: Product;
  participants?: ConversationParticipant[];
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
  } | null;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
};