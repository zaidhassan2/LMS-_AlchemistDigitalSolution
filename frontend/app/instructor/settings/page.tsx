"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsView } from "@/components/domain/SettingsView";

export default function InstructorSettingsPage() {
  return (
    <AppShell role="instructor" title="Settings">
      <SettingsView role="instructor" />
    </AppShell>
  );
}
