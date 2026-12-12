"use client";

import React, { useState } from "react";
import { Megaphone } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { Role } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Tabs } from "@/components/ui/Tabs";
import { StatusPill } from "@/components/ui/Badges";
import { ChatThread, InboxConversation, InboxList } from "@/components/domain/MessagingWidgets";

export function MessagesInboxView({ role }: { role: Role }) {
  const {
    profiles,
    messagePeers,
    messages,
    announcements,
    batches,
    enrollments,
    currentProfile,
    sendMessage,
    markAnnouncementRead,
    searchQuery,
    unreadAnnouncementsCount,
  } = useAppStore();

  const [tab, setTab] = useState<"direct" | "announcements">("direct");

  // Build 1-on-1 threads visible to current role. Peers are limited to users
  // the current user can actually reach: existing thread participants,
  // batchmates/instructors of their batches, and the admin desk.
  const dmMessages = messages.filter((m) => !m.batch_id);

  const reachableIds = new Set<string>();
  dmMessages.forEach((m) => {
    if (m.sender_id === currentProfile.id && m.recipient_id) {
      reachableIds.add(m.recipient_id);
    }
    if (m.recipient_id === currentProfile.id) {
      reachableIds.add(m.sender_id);
    }
  });
  enrollments.forEach((e) => {
    if (e.student_id !== currentProfile.id) reachableIds.add(e.student_id);
  });
  const myBatchIds = new Set([
    ...enrollments.map((e) => e.batch_id),
    ...(role === "instructor" ? batches.map((b) => b.id) : []),
  ]);
  batches
    .filter((b) => myBatchIds.has(b.id))
    .forEach((b) => reachableIds.add(b.instructor_id));
  profiles
    .filter((p) => p.role === "admin")
    .forEach((p) => reachableIds.add(p.id));

  // Peers come from the API (/message-peers) in production — it applies the
  // same can-message rules server-side. Mock mode keeps the derived list.
  const peers = isSupabaseConfigured()
    ? messagePeers
    : profiles.filter(
        (p) => p.id !== currentProfile.id && reachableIds.has(p.id)
      );

  const conversations: InboxConversation[] = peers
    .filter((p) =>
      searchQuery
        ? p.full_name.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .map((peer) => {
      const threadMsgs = dmMessages.filter(
        (m) =>
          (m.sender_id === peer.id && m.recipient_id === currentProfile.id) ||
          (m.sender_id === currentProfile.id && m.recipient_id === peer.id)
      );
      const lastMsg = threadMsgs[threadMsgs.length - 1];
      const unreadCount = threadMsgs.filter(
        (m) => m.is_unread && m.sender_id === peer.id
      ).length;
      const defaultThreadId = [currentProfile.id, peer.id].sort().join("-");
      return {
        threadId: lastMsg?.thread_id ?? defaultThreadId,
        peer,
        preview: lastMsg?.body ?? "Start a conversation",
        time: lastMsg?.sent_at ?? "—",
        unreadCount,
      };
    })
    .sort((a, b) => (b.unreadCount > 0 ? 1 : 0) - (a.unreadCount > 0 ? 1 : 0));

  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    conversations[0]?.threadId ?? ""
  );

  const selectedConv =
    conversations.find((c) => c.threadId === selectedThreadId) ??
    conversations[0];

  const activeThreadMessages = selectedConv
    ? dmMessages.filter(
        (m) =>
          m.thread_id === selectedConv.threadId ||
          (m.sender_id === selectedConv.peer.id &&
            m.recipient_id === currentProfile.id) ||
          (m.sender_id === currentProfile.id &&
            m.recipient_id === selectedConv.peer.id)
      )
    : [];

  return (
    <div className="space-y-5">
      <Tabs
        value={tab}
        onChange={(v) => setTab(v as "direct" | "announcements")}
        items={[
          { id: "direct", label: "Direct" },
          {
            id: "announcements",
            label: "Announcements",
            badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined,
          },
        ]}
      />

      {tab === "direct" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Widget title="Conversations" className="lg:col-span-5">
            <InboxList
              conversations={conversations}
              selectedThreadId={selectedConv?.threadId ?? ""}
              onSelect={setSelectedThreadId}
            />
          </Widget>

          <Widget className="lg:col-span-7 flex flex-col">
            {selectedConv ? (
              <ChatThread
                title={selectedConv.peer.full_name}
                subtitle={`${selectedConv.peer.role} · ${selectedConv.peer.email}`}
                messages={activeThreadMessages}
                profiles={profiles}
                currentProfileId={currentProfile.id}
                onSend={(text) =>
                  sendMessage(selectedConv.threadId, text, {
                    recipient_id: selectedConv.peer.id,
                  })
                }
              />
            ) : (
              <p className="text-[15px] text-muted py-12 text-center">
                Select a conversation to reply.
              </p>
            )}
          </Widget>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => {
            const batch = batches.find((b) => b.id === ann.batch_id);
            const author = profiles.find((p) => p.id === ann.author_id);
            return (
              <Widget key={ann.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-10 h-10 rounded-pill inline-flex items-center justify-center shrink-0 ${
                        ann.is_read
                          ? "bg-canvas text-muted"
                          : "bg-volt text-ink"
                      }`}
                    >
                      <Megaphone size={18} strokeWidth={1.75} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusPill tone={ann.is_read ? "neutral" : "electric"}>
                          {ann.tag}
                        </StatusPill>
                        <span className="text-[13px] text-muted">
                          {batch?.name ?? "All batches"} · {ann.created_at}
                        </span>
                      </div>
                      <h3 className="font-heading text-[18px] font-semibold text-ink">
                        {ann.title}
                      </h3>
                      <p className="text-[15px] text-text mt-1 max-w-[65ch]">
                        {ann.body}
                      </p>
                      <p className="text-[13px] text-muted mt-2">
                        Posted by {author?.full_name ?? "Instructor"} ·{" "}
                        {ann.read_count}/{ann.total_recipients} read
                      </p>
                    </div>
                  </div>

                  {!ann.is_read ? (
                    <button
                      type="button"
                      onClick={() => markAnnouncementRead(ann.id)}
                      className="rounded-pill bg-electric-50 text-electric px-3.5 py-1.5 text-[13px] font-semibold hover:bg-electric hover:text-white transition-colors"
                    >
                      Mark as read
                    </button>
                  ) : (
                    <StatusPill tone="mint">Read</StatusPill>
                  )}
                </div>
              </Widget>
            );
          })}
        </div>
      )}
    </div>
  );
}
