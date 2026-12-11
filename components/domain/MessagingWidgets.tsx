"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import { Message, Profile } from "@/lib/types";
import { Badge } from "@/components/ui/Badges";

export function ChatThread({
  title,
  subtitle,
  messages,
  profiles,
  currentProfileId,
  onSend,
  compact = false,
  unreadDividerCount = 0,
}: {
  title?: string;
  subtitle?: string;
  messages: Message[];
  profiles: Profile[];
  currentProfileId: string;
  onSend: (text: string) => void;
  compact?: boolean;
  unreadDividerCount?: number;
}) {
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setDraft("");
  };

  const dividerStartIdx =
    unreadDividerCount > 0 && messages.length >= unreadDividerCount
      ? messages.length - unreadDividerCount
      : -1;

  return (
    <div className="flex flex-col h-full">
      {title && (
        <div className="pb-3 mb-3 border-b border-line">
          <h3 className="font-heading text-[16px] font-semibold text-ink">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[13px] text-muted">{subtitle}</p>
          )}
        </div>
      )}

      <div
        className={`flex-1 overflow-y-auto space-y-3 pr-1 ${
          compact ? "max-h-[340px]" : "min-h-[320px] max-h-[460px]"
        }`}
      >
        {messages.map((msg, idx) => {
          const isOwn = msg.sender_id === currentProfileId;
          const sender = profiles.find((p) => p.id === msg.sender_id);
          const showDivider = idx === dividerStartIdx;

          return (
            <React.Fragment key={msg.id}>
              {showDivider && (
                <div className="flex items-center gap-2 py-1">
                  <div className="flex-1 h-px bg-line" />
                  <span className="rounded-pill bg-volt px-2.5 py-0.5 text-[11px] font-bold text-ink">
                    {unreadDividerCount} new messages
                  </span>
                  <div className="flex-1 h-px bg-line" />
                </div>
              )}

              <div
                className={`flex flex-col ${
                  isOwn ? "items-end" : "items-start"
                }`}
              >
                {!isOwn && sender && (
                  <span className="text-[12px] font-semibold text-muted mb-1 px-1">
                    {sender.full_name} · {msg.sent_at}
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-row px-3.5 py-2.5 text-[14px] leading-relaxed ${
                    isOwn
                      ? "bg-electric text-white"
                      : "bg-canvas text-ink"
                  }`}
                >
                  {msg.body}
                </div>
                {isOwn && (
                  <span className="text-[11px] text-muted mt-1 px-1">
                    {msg.sent_at}
                  </span>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-3 pt-3 border-t border-line flex items-center gap-2"
      >
        <label htmlFor="chat-input" className="sr-only">
          Write a message
        </label>
        <input
          id="chat-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message..."
          className="flex-1 h-10 rounded-pill bg-canvas border border-line px-4 text-[14px] text-ink placeholder:text-muted focus:border-electric"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="w-10 h-10 rounded-pill bg-electric text-white inline-flex items-center justify-center hover:opacity-95 active:scale-[0.97] shrink-0"
        >
          <Send size={16} strokeWidth={1.75} />
        </button>
      </form>
    </div>
  );
}

export type InboxConversation = {
  threadId: string;
  peer: Profile;
  preview: string;
  time: string;
  unreadCount: number;
};

export function InboxList({
  conversations,
  selectedThreadId,
  onSelect,
}: {
  conversations: InboxConversation[];
  selectedThreadId: string;
  onSelect: (threadId: string) => void;
}) {
  return (
    <div className="space-y-2">
      {conversations.map((conv) => {
        const active = conv.threadId === selectedThreadId;
        return (
          <button
            key={conv.threadId}
            type="button"
            onClick={() => onSelect(conv.threadId)}
            className={`w-full text-left flex items-center gap-3 rounded-row p-3 transition-colors ${
              active ? "bg-electric-50" : "bg-surface hover:bg-canvas"
            }`}
          >
            <span
              className="w-10 h-10 rounded-pill text-white text-[13px] font-bold inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: conv.peer.avatar_color }}
            >
              {conv.peer.avatar_initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[15px] text-ink truncate">
                  {conv.peer.full_name}
                </span>
                <span className="text-[12px] text-muted shrink-0">
                  {conv.time}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <p className="text-[13px] text-muted truncate">
                  <span className="capitalize">{conv.peer.role}</span> ·{" "}
                  {conv.preview}
                </p>
                {conv.unreadCount > 0 && (
                  <Badge tone="volt">{conv.unreadCount}</Badge>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
