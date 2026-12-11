"use client";

import React from "react";
import Link from "next/link";
import { useAppStore } from "@/lib/store";

export function AdminRecentMessagesWidget() {
  const { messages, profiles } = useAppStore();
  const studentMsgs = messages
    .filter((m) => {
      const sender = profiles.find((p) => p.id === m.sender_id);
      return sender?.role === "student";
    })
    .slice(-4)
    .reverse();

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-heading text-[16px] font-semibold text-ink">
          Recent student messages
        </h3>
        <Link
          href="/admin/messages"
          className="text-[13px] font-semibold text-electric hover:underline"
        >
          Open inbox
        </Link>
      </div>
      <div className="space-y-2.5">
        {studentMsgs.map((msg) => {
          const sender = profiles.find((p) => p.id === msg.sender_id);
          return (
            <Link
              key={msg.id}
              href="/admin/messages"
              className="block rounded-row bg-canvas p-3 hover:bg-electric-50 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[13px] font-semibold text-ink">
                  {sender?.full_name}
                </span>
                <span className="text-[11px] text-muted">{msg.sent_at}</span>
              </div>
              <p className="text-[13px] text-text line-clamp-2">{msg.body}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
