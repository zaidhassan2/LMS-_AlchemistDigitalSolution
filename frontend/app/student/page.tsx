"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { BarChartWidget, CapsuleBarChart, CapsuleWeek } from "@/components/data/Charts";
import { StatusPill } from "@/components/ui/Badges";
import {
  AnnouncementCard,
  CourseRow,
  HourTimeline,
  scheduleToTimelineBlocks,
} from "@/components/domain/DashboardItems";
import { NotEnrolledNotice } from "@/components/domain/NotEnrolledNotice";

type PerfDatum = { label: string; score: number; isBest?: boolean };

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Matches the "13 Dec 2026" format the API returns for completed_at /
// submitted_at so real activity can be bucketed into the week chart.
function dayKey(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export default function StudentDashboardPage() {
  const {
    enrollments,
    courses,
    lessons,
    announcements,
    submissions,
    assignments,
    lessonProgress,
    scheduleEvents,
    currentProfile,
    announcementCardDismissed,
    dismissAnnouncementCard,
    searchQuery,
    scope,
  } = useAppStore();

  // Today's real schedule events (already scoped to this student).
  const todayDow = new Date().getDay();
  const todayBlocks = scheduleToTimelineBlocks(
    scheduleEvents.filter((e) => e.day_index === todayDow)
  );

  // Lesson performance = average graded score (%) per assignment.
  const perfData = useMemo<PerfDatum[]>(() => {
    const byAsg = new Map<string, { sum: number; n: number }>();
    for (const s of submissions) {
      if (s.status !== "graded" || typeof s.score !== "number") continue;
      const asg = assignments.find((a) => a.id === s.assignment_id);
      const max = asg?.max_score ?? 10;
      const agg = byAsg.get(s.assignment_id) ?? { sum: 0, n: 0 };
      agg.sum += (s.score / Math.max(1, max)) * 100;
      agg.n += 1;
      byAsg.set(s.assignment_id, agg);
    }
    const rows = [...byAsg.entries()]
      .slice(0, 6)
      .map(([id, v]) => {
        const title =
          assignments.find((a) => a.id === id)?.title ?? "Assessment";
        return {
          id,
          label: title.length > 13 ? `${title.slice(0, 12)}…` : title,
          score: Math.round(v.sum / v.n),
        };
      });
    const best = Math.max(0, ...rows.map((r) => r.score));
    return rows.map((r) => ({
      label: r.label,
      score: r.score,
      isBest: r.score === best && best > 0,
    }));
  }, [submissions, assignments]);

  // Time-spent chart repurposed as real weekly activity: lessons completed,
  // assignments and quizzes submitted per day over the last 7 days.
  const timeWeeks = useMemo<CapsuleWeek[]>(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { date: d, key: dayKey(d), day: DAY_NAMES[d.getDay()] };
    });
    const counts = days.map(() => ({ video: 0, assignments: 0, quizzes: 0 }));
    const idxFor = (dateStr?: string) =>
      days.findIndex((d) => d.key === dateStr);
    for (const p of lessonProgress) {
      if (p.status !== "completed" || !p.completed_at) continue;
      const i = idxFor(p.completed_at);
      if (i >= 0) counts[i].video += 1;
    }
    for (const s of submissions) {
      if (!s.submitted_at) continue;
      const i = idxFor(s.submitted_at);
      if (i < 0) continue;
      const kind = assignments.find((a) => a.id === s.assignment_id)?.kind;
      if (kind === "quiz") counts[i].quizzes += 1;
      else counts[i].assignments += 1;
    }
    return [
      {
        monthLabel: days[6].date.toLocaleString("en", { month: "short" }),
        days: days.map((d, i) => ({ day: d.day, ...counts[i] })),
      },
    ];
  }, [lessonProgress, submissions, assignments]);

  const lessonsCompletedThisWeek = useMemo(
    () => timeWeeks[0]?.days.reduce((s, d) => s + d.video, 0) ?? 0,
    [timeWeeks]
  );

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

  // Featured card shows the latest real announcement (unread first).
  const featuredAnn =
    announcements.find((a) => !a.is_read) ?? announcements[0];
  const showAnnouncementCard = !announcementCardDismissed && Boolean(featuredAnn);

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
          title="Today's activity"
          blocks={todayBlocks}
        />
      }
    >
      {enrollments.length === 0 ? (
        <NotEnrolledNotice />
      ) : (
        /* Top charts row */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <BarChartWidget
            title="Lesson performance"
            data={perfBars}
            footerText={`${lessonsCompletedThisWeek} lesson${lessonsCompletedThisWeek === 1 ? "" : "s"} completed this week`}
          />
          <CapsuleBarChart title="Time spent learning" weeks={timeWeeks} />
        </div>
      )}

      {/* Courses + Announcement Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <Widget
          title="Your courses"
          countText={`${studentEnrollments.length} results`}
          actionLabel="View all"
          actionHref="/student/classes"
          className={showAnnouncementCard ? "lg:col-span-8" : "lg:col-span-12"}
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

        {showAnnouncementCard && featuredAnn && (
          <div className="lg:col-span-4">
            <AnnouncementCard
              tag="ANNOUNCEMENT"
              title={featuredAnn.title}
              ctaHref="/student/messages"
              ctaLabel="View"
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
