"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  MiniCalendar,
  WeekCalendar,
} from "@/components/domain/CalendarWidgets";

export default function StudentSchedulePage() {
  const { scheduleEvents, searchQuery } = useAppStore();

  const filtered = scheduleEvents.filter((ev) =>
    searchQuery
      ? ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ev.course_title.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  return (
    <AppShell
      role="student"
      title="Schedule"
      rightWidget={<MiniCalendar events={filtered} />}
    >
      <WeekCalendar events={filtered} />
    </AppShell>
  );
}
