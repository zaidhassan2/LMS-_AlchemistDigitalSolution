"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MessagesInboxView } from "@/components/domain/MessagesInboxView";

export default function AdminMessagesPage() {
  return (
    <AppShell role="admin" title="Messages">
      <MessagesInboxView role="admin" />
    </AppShell>
  );
}
