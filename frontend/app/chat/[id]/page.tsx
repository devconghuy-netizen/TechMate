"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import ConversationSidebar from "../../../components/chat/ConversationSidebar";
import ChatPanel from "../../../components/chat/ChatPanel";

import {
  getConversationById,
  getMyConversations,
} from "../../../lib/conversations";
import { getMessages, markMessagesAsRead } from "../../../lib/messages";
import { markAllNotificationsAsRead } from "../../../lib/notifications";
import { socket } from "../../../lib/socket";

import type { Conversation } from "../../../types/conversation";
import type { Message } from "../../../types/message";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function ChatDetailPage() {
  const { id } = useParams();
  const { t } = useLanguage();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function refreshConversationList() {
    const conversationList = await getMyConversations();
    setConversations(conversationList);
  }

  async function fetchChat() {
    try {
      setError("");

      const [conversationList, conversationData, messagesData] =
        await Promise.all([
          getMyConversations(),
          getConversationById(id as string),
          getMessages(id as string),
        ]);

      setConversations(conversationList);
      setConversation(conversationData);
      setMessages(messagesData.data);

      await markMessagesAsRead(id as string);
      await markAllNotificationsAsRead();

      await refreshConversationList();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.chat.failedToLoad);
    } finally {
      setLoading(false);
    }
  }

  function updateSidebarLastMessage(message: Message) {
    setConversations((prev) =>
      prev.map((conversationItem) => {
        if (conversationItem.id !== message.conversationId) {
          return conversationItem;
        }

        const isIncoming = message.senderId !== currentUserId;

        return {
          ...conversationItem,
          lastMessage: {
            id: message.id,
            content: message.content,
            createdAt: message.createdAt,
          },
          unreadCount:
            conversationItem.id === id
              ? 0
              : isIncoming
                ? (conversationItem.unreadCount ?? 0) + 1
                : conversationItem.unreadCount ?? 0,
        };
      }),
    );
  }

  function handleContentChange(value: string) {
    setContent(value);

    if (!id) return;

    socket.emit("typing", {
      conversationId: id as string,
    });
  }

  useEffect(() => {
    const userRaw = localStorage.getItem("user");
    const token = localStorage.getItem("accessToken");

    if (userRaw) {
      const user = JSON.parse(userRaw);
      setCurrentUserId(user.id);
    }

    if (!token) {
      setError(t.chat.unauthorized);
      setLoading(false);
      return;
    }

    socket.auth = { token };

    function handleConnect() {
      socket.emit("joinConversation", {
        conversationId: id as string,
      });
    }

    async function handleNewMessage(message: Message) {
      if (message.conversationId !== id) return;

      setMessages((prev) => {
        const exists = prev.some((item) => item.id === message.id);
        if (exists) return prev;
        return [...prev, message];
      });

      setTypingUserIds((prev) => prev.filter((userId) => userId !== message.senderId));

      updateSidebarLastMessage(message);

      if (message.senderId !== currentUserId) {
        await markMessagesAsRead(id as string);
        await refreshConversationList();
      }
    }

    function handleTyping(data: { conversationId: string; userId: string }) {
      if (data.conversationId !== id) return;
      if (data.userId === currentUserId) return;

      setTypingUserIds((prev) =>
        prev.includes(data.userId) ? prev : [...prev, data.userId],
      );
    }

    function handleStopTyping(data: { conversationId: string; userId: string }) {
      if (data.conversationId !== id) return;

      setTypingUserIds((prev) => prev.filter((userId) => userId !== data.userId));
    }

    function handleConnectError() {
      setError(t.chat.socketError);
    }

    socket.on("connect", handleConnect);
    socket.on("newMessage", handleNewMessage);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    socket.on("connect_error", handleConnectError);

    if (!socket.connected) {
      socket.connect();
    } else {
      handleConnect();
    }

    if (id) {
      fetchChat();
    }

    return () => {
      socket.emit("stopTyping", {
        conversationId: id as string,
      });

      socket.off("connect", handleConnect);
      socket.off("newMessage", handleNewMessage);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
      socket.off("connect_error", handleConnectError);
    };
  }, [id, currentUserId]);

  async function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmed = content.trim();
    if (!trimmed) return;

    try {
      setSending(true);

      socket.emit("stopTyping", {
        conversationId: id as string,
      });

      socket.emit("sendMessage", {
        conversationId: id as string,
        content: trimmed,
      });

      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.chat.failedToSend);
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <p className="p-8">{t.chat.loadingChat}</p>;
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-4xl rounded-xl bg-white p-6 shadow">
          <p className="text-red-600">{error}</p>

          <Link href="/products" className="mt-4 inline-block text-blue-600">
            {t.chat.backToProducts}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-6">
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={id as string}
        />

        <ChatPanel
          conversation={conversation}
          messages={messages}
          currentUserId={currentUserId}
          content={content}
          sending={sending}
          typingUserIds={typingUserIds}
          onContentChange={handleContentChange}
          onSend={handleSend}
        />
      </div>
    </main>
  );
}