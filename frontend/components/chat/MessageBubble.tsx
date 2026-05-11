"use client";

import type { Message } from "../../types/message";

type Props = {
  message: Message;
  isMine: boolean;
};

export default function MessageBubble({ message, isMine }: Props) {
  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[70%] rounded-2xl px-4 py-3 ${
          isMine ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
        }`}
      >
        {!isMine && (
          <p className="mb-1 text-xs font-semibold text-gray-500">
            {message.sender?.fullName || "User"}
          </p>
        )}

        <p>{message.content}</p>

        <p
          className={`mt-1 text-xs ${
            isMine ? "text-blue-100" : "text-gray-400"
          }`}
        >
          {new Date(message.createdAt).toLocaleString("vi-VN")}
        </p>
      </div>
    </div>
  );
}