"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsView } from "@/components/domain/SettingsView";

export default function StudentSettingsPage() {
  return (
    <AppShell role="student" title="Settings">
      <SettingsView role="student" />
    </AppShell>
  );
}
