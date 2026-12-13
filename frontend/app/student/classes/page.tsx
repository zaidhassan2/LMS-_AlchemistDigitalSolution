"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { listCourseLessonsForViewer } from "@/lib/api/lessons";
import { Widget } from "@/components/data/Widget";
import { Donut } from "@/components/data/Charts";
import {
  ClassHeroBanner,
  MiniCourseBanner,
} from "@/components/domain/CourseBanners";
import { LessonRow } from "@/components/domain/DashboardItems";
import { StatusPill } from "@/components/ui/Badges";
import { Lesson } from "@/lib/types";

export default function StudentClassesPage() {
  const {
    enrollments,
    courses,
    lessonProgress,
    announcements,
    markAnnouncementRead,
    profiles,
    batches,
    currentProfile,
    searchQuery,
    scope,
  } = useAppStore();

  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({});

  const enrolledCourseIds = enrollments.map((e) => e.course_id);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        enrolledCourseIds.map(async (cid) => {
          const rows = await listCourseLessonsForViewer(scope, cid);
          return [cid, rows] as const;
        })
      );
      if (!cancelled) {
        setLessonsByCourse(Object.fromEntries(entries));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrolledCourseIds.join(","), scope.userId]);

  // Primary class = enrolment with the most progress (fallback: first).
  const primaryEnrollment = [...enrollments].sort(
    (a, b) => b.progress_pct - a.progress_pct
  )[0];
  const primaryCourse = courses.find(
    (c) => c.id === primaryEnrollment?.course_id
  );
  const primaryBatchId = primaryEnrollment?.batch_id;
  const primaryBatch = batches.find((b) => b.id === primaryBatchId);
  const batchInstructor = primaryBatch
    ? profiles.find((p) => p.id === primaryBatch.instructor_id)
    : undefined;
  const peerAvatars = [
    batchInstructor?.avatar_initials,
    currentProfile.avatar_initials,
  ].filter((x): x is string => Boolean(x));
  const peerCount = Math.max(0, (primaryBatch?.student_count ?? 1) - 1);

  const courseLessons = primaryCourse
    ? lessonsByCourse[primaryCourse.id] ?? []
    : [];

  const visibleLessons = courseLessons.filter((l) =>
    searchQuery
      ? l.title.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const publishedLessons = visibleLessons.filter(
    (l) => l.status === "Published"
  );
  const completedCount = publishedLessons.filter((l) =>
    lessonProgress.some(
      (lp) => lp.lesson_id === l.id && lp.status === "completed"
    )
  ).length;

  const nextLesson =
    publishedLessons.find(
      (l) =>
        !lessonProgress.some(
          (lp) => lp.lesson_id === l.id && lp.status === "completed"
        )
    ) ?? publishedLessons[0];

  // Real batch announcements feed (replaces the old fake group chat).
  const batchAnnouncements = announcements
    .filter(
      (a) =>
        !primaryBatchId ||
        a.batch_id === primaryBatchId ||
        a.batch_id === ""
    )
    .slice(0, 6);

  const otherCourses = enrollments
    .map((e) => courses.find((c) => c.id === e.course_id))
    .filter(
      (c): c is NonNullable<typeof c> =>
        Boolean(c) && c?.id !== primaryCourse?.id
    )
    .slice(0, 3);
  const tints: Array<"lilac" | "ink" | "volt"> = ["lilac", "ink", "volt"];

  return (
    <AppShell
      role="student"
      title="My Classes"
      rightWidget={
        primaryBatchId ? (
          <Widget title="Batch announcements">
            {batchAnnouncements.length === 0 ? (
              <p className="text-[14px] text-muted py-4 text-center">
                No announcements for this batch yet.
              </p>
            ) : (
              <div className="space-y-2">
                {batchAnnouncements.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      if (!a.is_read) markAnnouncementRead(a.id);
                    }}
                    className="w-full text-left rounded-row bg-canvas px-3.5 py-2.5 hover:bg-electric-50/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[14px] text-ink leading-snug min-w-0">
                        {a.title}
                      </p>
                      {!a.is_read && <StatusPill tone="rose">New</StatusPill>}
                    </div>
                    <p className="text-[12px] text-muted mt-0.5">
                      {a.created_at}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Widget>
        ) : undefined
      }
    >
      {primaryCourse && primaryEnrollment ? (
        <>
          {/* Hero Class Banner */}
          <ClassHeroBanner
            title={primaryCourse.title}
            lessonsLabel={`${primaryEnrollment.lessons_completed}/${primaryEnrollment.lessons_total} lessons`}
            nextLabel={
              nextLesson
                ? `Next: Lesson ${nextLesson.lesson_number} · ${nextLesson.title}`
                : "Course complete — review notes"
            }
            playHref={
              nextLesson
                ? `/student/player/${nextLesson.id}`
                : "/student/certificate"
            }
            avatars={peerAvatars}
            peerCount={peerCount}
          />

          {/* Continue lessons + Task progress donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-2">
            <Widget
              title="Continue lessons"
              countText={`${completedCount} completed`}
              actionLabel="Open player"
              actionHref={
                nextLesson
                  ? `/student/player/${nextLesson.id}`
                  : "/student/classes"
              }
              className="lg:col-span-8"
            >
              <div className="space-y-2.5">
                {visibleLessons.slice(0, 6).map((lesson) => {
                  const locked = lesson.status !== "Published";
                  if (locked) {
                    return (
                      <div
                        key={lesson.id}
                        aria-disabled="true"
                        className="flex items-center justify-between gap-4 rounded-row px-4 py-3.5 bg-surface border border-line opacity-70"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-9 h-9 rounded-pill bg-canvas text-muted text-[14px] font-bold inline-flex items-center justify-center shrink-0">
                            {lesson.lesson_number}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[15px] text-muted truncate">
                              {lesson.title}
                            </p>
                            <p className="text-[13px] text-muted">
                              {lesson.duration}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted shrink-0">
                          <Lock size={13} strokeWidth={2} />
                          Draft
                        </span>
                      </div>
                    );
                  }
                  const prog = lessonProgress.find(
                    (lp) => lp.lesson_id === lesson.id
                  );
                  const status = prog?.status ?? "upcoming";
                  return (
                    <LessonRow
                      key={lesson.id}
                      lessonNumber={lesson.lesson_number}
                      title={lesson.title}
                      duration={lesson.duration}
                      status={status}
                      metaLabel={lesson.due_label ?? "Upcoming"}
                      href={`/student/player/${lesson.id}`}
                    />
                  );
                })}
                {visibleLessons.length === 0 && (
                  <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                    {courseLessons.length === 0
                      ? "Lessons are still being prepared for this course."
                      : "No lessons match your search."}
                  </p>
                )}
              </div>
            </Widget>

            <div className="lg:col-span-4">
              <Donut
                title="Task progress"
                centerValue={`${primaryEnrollment.progress_pct}%`}
                centerLabel="On track"
                slices={[
                  {
                    name: "Completed",
                    value: primaryEnrollment.progress_pct,
                    color: "#2F5BFF",
                  },
                  {
                    name: "Remaining",
                    value: Math.max(
                      0,
                      100 - primaryEnrollment.progress_pct
                    ),
                    color: "#ECEDF1",
                  },
                ]}
              />
            </div>
          </div>

          {/* Other courses compact stacked mini-banners */}
          {otherCourses.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Other courses
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                {otherCourses.map((course, i) => {
                  const firstPublished = (
                    lessonsByCourse[course.id] ?? []
                  ).find((l) => l.status === "Published");
                  return (
                    <MiniCourseBanner
                      key={course.id}
                      course={course}
                      tint={tints[i % tints.length]}
                      href={
                        firstPublished
                          ? `/student/player/${firstPublished.id}`
                          : "/student/classes"
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <Widget title="My Classes">
          <p className="text-[15px] text-muted py-8 text-center">
            Your account is ready. The academy admin will enrol you in a batch.
          </p>
        </Widget>
      )}
    </AppShell>
  );
}
