"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MessagesInboxView } from "@/components/domain/MessagesInboxView";

export default function StudentMessagesPage() {
  return (
    <AppShell role="student" title="Messages">
      <MessagesInboxView role="student" />
    </AppShell>
  );
}
