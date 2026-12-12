"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import * as analyticsApi from "@/lib/api/analytics";
import { Widget } from "@/components/data/Widget";
import { BarChartWidget, CapsuleBarChart, CapsuleWeek } from "@/components/data/Charts";
import { StatusPill } from "@/components/ui/Badges";
import {
  AnnouncementCard,
  CourseRow,
  HourTimeline,
  TimelineBlock,
} from "@/components/domain/DashboardItems";
type PerfDatum = { label: string; score: number; isBest?: boolean };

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
    announcements,
    currentProfile,
    announcementCardDismissed,
    dismissAnnouncementCard,
    searchQuery,
    scope,
  } = useAppStore();

  const [perfData, setPerfData] = useState<PerfDatum[]>([]);
  const [timeWeeks, setTimeWeeks] = useState<CapsuleWeek[]>([]);

  useEffect(() => {
    analyticsApi.getLessonPerformance().then(setPerfData).catch(() => {});
    analyticsApi.getTimeSpentWeeks().then(setTimeWeeks).catch(() => {});
  }, []);

  // Enrollments are already scoped to the signed-in student by the service.
  const studentEnrollments = enrollments.filter((e) => {
    if (!searchQuery) return true;
    const course = courses.find((c) => c.id === e.course_id);
    return course?.title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const firstName = currentProfile.full_name.split(" ")[0] || "there";

  const perfBars = perfData.map((d) => ({
    label: d.label,
    value: d.score,
    isBest: d.isBest,
  }));

  const unreadAnnouncements = announcements.filter((a) => !a.is_read).slice(0, 3);

  const getStartLessonHref = (courseId: string) => {
    const firstLesson = lessons.find((l) => l.course_id === courseId);
    return firstLesson
      ? `/student/player/${firstLesson.id}`
      : "/student/classes";
  };

  void scope;

  return (
    <AppShell
      role="student"
      title={`Let's pick up where you left off, ${firstName}`}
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
        <CapsuleBarChart title="Time spent learning" weeks={timeWeeks} />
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

      {/* Announcements with unread badges */}
      <Widget
        title="Announcements"
        countText={`${unreadAnnouncements.length} unread`}
        actionLabel="Open inbox"
        actionHref="/student/messages"
      >
        {announcements.length === 0 ? (
          <p className="rounded-row bg-canvas px-4 py-6 text-[15px] text-muted text-center">
            No announcements for your batches yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {announcements.slice(0, 4).map((a) => (
              <Link
                key={a.id}
                href="/student/messages"
                className="flex items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3 hover:bg-electric-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] text-ink truncate">
                    {a.title}
                  </p>
                  <p className="text-[13px] text-muted">{a.created_at}</p>
                </div>
                {!a.is_read && (
                  <StatusPill tone="rose">New</StatusPill>
                )}
              </Link>
            ))}
          </div>
        )}
      </Widget>
    </AppShell>
  );
}
