"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { StatRow, StatWidget, Widget } from "@/components/data/Widget";
import { BarChartWidget } from "@/components/data/Charts";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Badges";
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
    hour: "15:00",
    title: "Express API Office Hours",
    timeRange: "15:00 – 16:00 · Portal Stream",
    tone: "electric",
  },
  {
    id: "ic-3",
    hour: "17:00",
    title: "Web Dev — Batch 04 Live Q&A",
    timeRange: "17:00 – 18:30 · React Hooks",
    tone: "butter",
  },
];

export default function InstructorDashboardPage() {
  const router = useRouter();
  const {
    batches,
    courses,
    enrollments,
    submissions,
    assignments,
    profiles,
    messages,
    toGradeCount,
    unreadDirectMessagesCount,
    searchQuery,
  } = useAppStore();

  const myStudentCount = new Set(enrollments.map((e) => e.student_id)).size;
  const myPublishedCourses = courses.filter((c) => c.status === "Published").length;
  const recentMessages = [...messages]
    .filter((m) => !m.batch_id)
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
    .slice(0, 4);

  const pendingSubmissions = submissions
    .filter((s) => s.status === "submitted")
    .filter((s) => {
      if (!searchQuery) return true;
      const stu = profiles.find((p) => p.id === s.student_id);
      const asg = assignments.find((a) => a.id === s.assignment_id);
      return (
        stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asg?.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });

  const batchBars = batches.slice(0, 4).map((b, i) => ({
    label: b.name.split(" — ")[0],
    value: b.completion_pct,
    isBest: i === 0,
  }));

  return (
    <AppShell
      role="instructor"
      title="Instructor Dashboard"
      rightWidget={
        <HourTimeline title="Today's classes" blocks={INSTRUCTOR_CLASSES} />
      }
    >
      <StatRow>
        <StatWidget
          label="My active students"
          value={myStudentCount}
          meta={`${batches.length} active batches`}
        />
        <StatWidget
          label="My published courses"
          value={myPublishedCourses}
          meta="Open builder →"
          onClick={() => router.push("/instructor/courses")}
        />
        <StatWidget
          label="To grade"
          value={toGradeCount}
          meta="Review queue →"
          highlight
          onClick={() => router.push("/instructor/grading")}
        />
        <StatWidget
          label="Unread messages"
          value={unreadDirectMessagesCount}
          meta="Open inbox →"
          onClick={() => router.push("/instructor/messages")}
        />
      </StatRow>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5">
          <BarChartWidget
            title="Batch progress"
            countText="4 cohorts"
            data={batchBars}
            footerText="Web Dev — Batch 04 leads at 80% module completion"
          />
        </div>

        <Widget
          title="Grading queue"
          countText={`${pendingSubmissions.length} shown`}
          actionLabel="Open full queue"
          actionHref="/instructor/grading"
          className="lg:col-span-7"
        >
          <div className="space-y-2.5">
            {pendingSubmissions.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                All visible submissions are graded.
              </p>
            ) : (
              pendingSubmissions.map((sub) => {
                const student = profiles.find((p) => p.id === sub.student_id);
                const asg = assignments.find((a) => a.id === sub.assignment_id);
                return (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[15px] text-ink truncate">
                        {student?.full_name} · {asg?.title}
                      </p>
                      <p className="text-[13px] text-muted mt-0.5">
                        Submitted {sub.submitted_at}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <StatusPill tone="butter">Waiting</StatusPill>
                      <Link href={`/instructor/grading?sub=${sub.id}`}>
                        <Button variant="electric" size="sm">
                          Grade
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Widget>

        {/* Recent student messages */}
        <Widget
          title="Recent student messages"
          countText={`${recentMessages.length} latest`}
          actionLabel="Open inbox"
          actionHref="/instructor/messages"
          className="lg:col-span-12"
        >
          {recentMessages.length === 0 ? (
            <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
              No direct messages yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recentMessages.map((m) => {
                const sender = profiles.find((p) => p.id === m.sender_id);
                return (
                  <div
                    key={m.id}
                    className="rounded-row bg-canvas px-4 py-3"
                  >
                    <p className="text-[13px] font-semibold text-muted">
                      {sender?.full_name ?? "Student"} · {m.sent_at}
                    </p>
                    <p className="text-[15px] text-text mt-1 line-clamp-2">
                      {m.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Widget>
      </div>
    </AppShell>
  );
}
