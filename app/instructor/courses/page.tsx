"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CourseBuilderView } from "@/components/domain/CourseBuilderView";
import { HourTimeline, TimelineBlock } from "@/components/domain/DashboardItems";

const INSTRUCTOR_CLASSES: TimelineBlock[] = [
  {
    id: "ic-1",
    hour: "11:00",
    title: "UI/UX — Batch 03 Critique",
    timeRange: "11:00 – 12:30 · Lab 2",
    tone: "mint",
  },
  {
    id: "ic-2",
    hour: "17:00",
    title: "Web Dev — Batch 04 Live Q&A",
    timeRange: "17:00 – 18:30 · React Hooks",
    tone: "butter",
  },
];

export default function InstructorCoursesPage() {
  return (
    <AppShell
      role="instructor"
      title="Courses"
      rightWidget={
        <HourTimeline title="Today's classes" blocks={INSTRUCTOR_CLASSES} />
      }
    >
      <CourseBuilderView />
    </AppShell>
  );
}
