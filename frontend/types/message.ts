export type MessageSender = {
  id: string;
  email?: string;
  fullName: string;
  avatarUrl?: string | null;
  role?: "USER" | "ADMIN";
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead?: boolean;
  createdAt: string;
  updatedAt?: string;
  sender?: MessageSender;
};

export type MessageListResponse = {
  data: Message[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};