"use client";

import { FormEvent, useEffect, useRef } from "react";
import type { Conversation } from "../../types/conversation";
import type { Message } from "../../types/message";
import MessageBubble from "./MessageBubble";
import { useLanguage } from "../../contexts/LanguageContext";

type Props = {
  conversation: Conversation | null;
  messages: Message[];
  currentUserId: string;
  content: string;
  sending: boolean;
  typingUserIds: string[];
  onContentChange: (value: string) => void;
  onSend: (e: FormEvent<HTMLFormElement>) => void;
};

export default function ChatPanel({
  conversation,
  messages,
  currentUserId,
  content,
  sending,
  typingUserIds,
  onContentChange,
  onSend,
}: Props) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { t } = useLanguage();

  const product = conversation?.product;
  const productImage = product?.images?.[0]?.imageUrl;
  const isTyping = typingUserIds.length > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUserIds]);

  return (
    <div className="col-span-2 flex h-[75vh] flex-col overflow-hidden rounded-xl bg-white shadow">
      <div className="border-b bg-white p-4">
        {product ? (
          <div className="flex items-center gap-4">
            {productImage ? (
              <img
                src={productImage}
                alt={product.title}
                className="h-14 w-14 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-200 text-xs text-gray-400">
                {t.common.noImage}
              </div>
            )}

            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold">{product.title}</h1>

              <p className="text-sm text-gray-500">
                {Number(product.price).toLocaleString("vi-VN")}{" "}
                {product.currency}
              </p>
            </div>
          </div>
        ) : (
          <h1 className="text-xl font-bold">{t.chat.title}</h1>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-5">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <p className="font-semibold text-gray-700">{t.chat.noMessages}</p>
              <p className="mt-1 text-sm text-gray-400">
                {t.chat.startConversation}
              </p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isMine={message.senderId === currentUserId}
            />
          ))
        )}

        {isTyping && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-white px-4 py-2 text-sm italic text-gray-500 shadow-sm">
              {t.chat.someoneTyping}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSend} className="border-t bg-white p-4">
        <div className="flex gap-3">
          <input
            className="flex-1 rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
            placeholder={t.chat.typeMessage}
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
          />

          <button
            disabled={sending || !content.trim()}
            className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? t.chat.sending : t.chat.send}
          </button>
        </div>
      </form>
    </div>
  );
}
