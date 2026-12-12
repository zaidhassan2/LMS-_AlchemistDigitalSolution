"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CourseBuilderView } from "@/components/domain/CourseBuilderView";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

export default function AdminCoursesPage() {
  return (
    <AppShell
      role="admin"
      title="Courses"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <CourseBuilderView allowInstructorAssign />
    </AppShell>
  );
}
