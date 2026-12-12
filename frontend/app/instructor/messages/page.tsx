"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MessagesInboxView } from "@/components/domain/MessagesInboxView";

export default function InstructorMessagesPage() {
  return (
    <AppShell role="instructor" title="Messages">
      <MessagesInboxView role="instructor" />
    </AppShell>
  );
}
