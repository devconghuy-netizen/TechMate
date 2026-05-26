"use client";

import { useEffect, useState } from "react";
import ConversationSidebar from "../../components/chat/ConversationSidebar";
import { getMyConversations } from "../../lib/conversations";
import type { Conversation } from "../../types/conversation";
import { SkeletonConversationRow } from "../../components/Skeleton";
import { EmptyState } from "../../components/EmptyState";
import { useLanguage } from "../../contexts/LanguageContext";

export default function ChatListPage() {
  const { t } = useLanguage();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchConversations() {
      try {
        setError("");
        const data = await getMyConversations();
        setConversations(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : t.chat.failedToLoad);
      } finally {
        setLoading(false);
      }
    }

    fetchConversations();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 p-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-3">
          <div className="divide-y rounded-xl bg-white shadow">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonConversationRow key={i} />
            ))}
          </div>
          <div className="flex h-[75vh] items-center justify-center rounded-xl bg-white shadow md:col-span-2" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-100 p-6">
        <div className="mx-auto max-w-6xl rounded-xl bg-white p-6 shadow">
          <p className="text-red-600">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-3">
        <ConversationSidebar conversations={conversations} />

        <div className="flex h-[75vh] items-center justify-center rounded-xl bg-white shadow md:col-span-2">
          {conversations.length === 0 ? (
            <EmptyState
              icon="💬"
              title={t.chat.noConversations}
              description={t.chat.noConversationsHint}
              action={{ label: t.chat.viewProduct, href: "/products" }}
            />
          ) : (
            <div className="text-center text-gray-400">
              <p className="text-4xl">💬</p>
              <p className="mt-3 font-medium">{t.chat.selectConversation}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}