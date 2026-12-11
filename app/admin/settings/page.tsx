"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsView } from "@/components/domain/SettingsView";

export default function AdminSettingsPage() {
  return (
    <AppShell role="admin" title="Settings">
      <SettingsView role="admin" />
    </AppShell>
  );
}
