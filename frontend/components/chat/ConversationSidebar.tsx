"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Conversation } from "../../types/conversation";
import { socket } from "../../lib/socket";
import { useLanguage } from "../../contexts/LanguageContext";

type Props = {
  conversations: Conversation[];
  activeConversationId?: string;
};

function getCurrentUserId() {
  const userRaw =
    typeof window !== "undefined" ? localStorage.getItem("user") : null;

  if (!userRaw) return "";

  try {
    const user = JSON.parse(userRaw);
    return user.id || "";
  } catch {
    return "";
  }
}

function getOtherUser(conversation: Conversation) {
  const currentUserId = getCurrentUserId();

  const otherParticipant = conversation.participants?.find(
    (participant) => participant.userId !== currentUserId,
  );

  return otherParticipant?.user;
}

export default function ConversationSidebar({
  conversations,
  activeConversationId,
}: Props) {
  const { t } = useLanguage();
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) return;

    socket.auth = { token };

    if (!socket.connected) {
      socket.connect();
    }

    function handleOnlineUsers(userIds: string[]) {
      setOnlineUserIds(userIds);
    }

    function handleUserOnline(data: { userId: string }) {
      setOnlineUserIds((prev) =>
        prev.includes(data.userId) ? prev : [...prev, data.userId],
      );
    }

    function handleUserOffline(data: { userId: string }) {
      setOnlineUserIds((prev) => prev.filter((id) => id !== data.userId));
    }

    socket.on("onlineUsers", handleOnlineUsers);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);

    socket.emit(
      "getOnlineUsers",
      undefined,
      (res: { onlineUserIds?: string[] }) => {
        setOnlineUserIds(res?.onlineUserIds ?? []);
      },
    );

    return () => {
      socket.off("onlineUsers", handleOnlineUsers);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);
    };
  }, []);

  return (
    <div className="col-span-1 rounded-xl bg-white p-4 shadow">
      <h2 className="mb-4 text-lg font-semibold">{t.chat.title}</h2>

      {conversations.length === 0 ? (
        <p className="text-gray-500">{t.chat.noConversations}</p>
      ) : (
        <div className="space-y-2">
          {conversations.map((conversation) => {
            const isActive = conversation.id === activeConversationId;
            const otherUser = getOtherUser(conversation);
            const otherUserName = otherUser?.fullName || "Unknown user";
            const isOnline = otherUser?.id
              ? onlineUserIds.includes(otherUser.id)
              : false;

            const unreadCount = conversation.unreadCount ?? 0;

            return (
              <Link
                key={conversation.id}
                href={`/chat/${conversation.id}`}
                className={`block rounded-lg p-3 transition ${
                  isActive ? "bg-blue-100" : "hover:bg-gray-100"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-semibold text-white">
                      {otherUserName.charAt(0).toUpperCase()}
                    </div>

                    {isOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
                    )}

                    {unreadCount > 0 && (
                      <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={`truncate ${
                          unreadCount > 0 ? "font-bold" : "font-semibold"
                        }`}
                      >
                        {otherUserName}
                      </p>

                      {isOnline && (
                        <span className="text-xs font-medium text-green-600">
                          {t.chat.online}
                        </span>
                      )}
                    </div>

                    <p className="truncate text-sm text-gray-600">
                      {conversation.product?.title || t.chat.product}
                    </p>

                    <p
                      className={`mt-1 truncate text-sm ${
                        unreadCount > 0
                          ? "font-semibold text-gray-800"
                          : "text-gray-400"
                      }`}
                    >
                      {conversation.lastMessage?.content || t.chat.noMessages}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}