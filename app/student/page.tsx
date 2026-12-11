"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  LESSON_PERFORMANCE_DATA,
  TIME_SPENT_WEEKS,
} from "@/lib/mock-data";
import { Widget } from "@/components/data/Widget";
import { BarChartWidget, CapsuleBarChart } from "@/components/data/Charts";
import {
  AnnouncementCard,
  CourseRow,
  HourTimeline,
  TimelineBlock,
} from "@/components/domain/DashboardItems";

const TODAY_TIMELINE: TimelineBlock[] = [
  {
    id: "tl-1",
    hour: "11:00",
    title: "Express Routing Lab Recording",
    timeRange: "11:00 – 12:00 · Completed",
    tone: "mint",
  },
  {
    id: "tl-2",
    hour: "14:00",
    title: "Assignment 01: Attendance API Due",
    timeRange: "14:00 – 15:00 · Web Dev — Batch 04",
    tone: "electric",
  },
  {
    id: "tl-3",
    hour: "16:00",
    title: "React Hooks Live Q&A Prep",
    timeRange: "16:00 – 17:00 · Live class at 7 PM",
    tone: "butter",
  },
];

export default function StudentDashboardPage() {
  const {
    enrollments,
    courses,
    lessons,
    announcementCardDismissed,
    dismissAnnouncementCard,
    searchQuery,
  } = useAppStore();

  const studentEnrollments = enrollments
    .filter((e) => e.student_id === "prof-hamza")
    .filter((e) => {
      if (!searchQuery) return true;
      const course = courses.find((c) => c.id === e.course_id);
      return course?.title.toLowerCase().includes(searchQuery.toLowerCase());
    });

  const perfBars = LESSON_PERFORMANCE_DATA.map((d) => ({
    label: d.label,
    value: d.score,
    isBest: d.isBest,
  }));

  const getStartLessonHref = (courseId: string) => {
    const firstLesson = lessons.find((l) => l.course_id === courseId);
    return `/student/player/${firstLesson?.id ?? "lesson-25"}`;
  };

  return (
    <AppShell
      role="student"
      title="Let's pick up where you left off, Hamza"
      rightWidget={
        <HourTimeline
          title="Today's activity · 11 December"
          blocks={TODAY_TIMELINE}
        />
      }
    >
      {/* Top charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarChartWidget
          title="Lesson performance"
          data={perfBars}
          footerText="8 lessons completed this week"
        />
        <CapsuleBarChart
          title="Time spent learning"
          weeks={TIME_SPENT_WEEKS}
        />
      </div>

      {/* Courses + Announcement Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <Widget
          title="Your courses"
          countText={`${studentEnrollments.length} results`}
          actionLabel="View all"
          actionHref="/student/classes"
          className={
            announcementCardDismissed ? "lg:col-span-12" : "lg:col-span-8"
          }
        >
          <div className="space-y-2.5">
            {studentEnrollments.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-[15px] text-muted text-center">
                No enrolled courses match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              studentEnrollments.map((enr, idx) => {
                const course = courses.find((c) => c.id === enr.course_id);
                if (!course) return null;
                return (
                  <CourseRow
                    key={enr.id}
                    title={course.title}
                    lessonsCompleted={enr.lessons_completed}
                    lessonsTotal={enr.lessons_total}
                    progressPct={enr.progress_pct}
                    href={getStartLessonHref(course.id)}
                    selected={idx === 0}
                  />
                );
              })
            )}
          </div>
        </Widget>

        {!announcementCardDismissed && (
          <div className="lg:col-span-4">
            <AnnouncementCard
              tag="LIVE CLASS"
              title="React hooks Q&A today, 7:00 PM"
              ctaHref="/student/messages"
              ctaLabel="Join link"
              onDismiss={dismissAnnouncementCard}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
