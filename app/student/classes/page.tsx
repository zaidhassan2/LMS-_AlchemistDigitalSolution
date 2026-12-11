"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { Donut } from "@/components/data/Charts";
import {
  ClassHeroBanner,
  MiniCourseBanner,
} from "@/components/domain/CourseBanners";
import { LessonRow } from "@/components/domain/DashboardItems";
import { ChatThread } from "@/components/domain/MessagingWidgets";

export default function StudentClassesPage() {
  const {
    enrollments,
    courses,
    lessons,
    lessonProgress,
    messages,
    profiles,
    currentProfile,
    sendMessage,
    searchQuery,
  } = useAppStore();

  const webEnrollment = enrollments.find((e) => e.id === "enr-hamza-web");
  const mernLessons = lessons
    .filter((l) => l.course_id === "course-mern")
    .filter((l) =>
      searchQuery
        ? l.title.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .sort((a, b) => a.order_index - b.order_index);

  const completedCount = mernLessons.filter((l) =>
    lessonProgress.some(
      (lp) => lp.lesson_id === l.id && lp.status === "completed"
    )
  ).length;

  const nextLesson =
    mernLessons.find(
      (l) =>
        !lessonProgress.some(
          (lp) => lp.lesson_id === l.id && lp.status === "completed"
        )
    ) ?? mernLessons[0];

  const batchMessages = messages.filter(
    (m) => m.thread_id === "batch-web-04"
  );

  const otherCourses = courses.filter((c) => c.id !== "course-mern").slice(0, 3);
  const tints: Array<"lilac" | "ink" | "volt"> = ["lilac", "ink", "volt"];

  return (
    <AppShell
      role="student"
      title="My Classes"
      rightWidget={
        <ChatThread
          title="Batch 04 group (28 classmates)"
          subtitle="Web Development · Live channel"
          messages={batchMessages}
          profiles={profiles}
          currentProfileId={currentProfile.id}
          compact
          unreadDividerCount={2}
          onSend={(body) =>
            sendMessage("batch-web-04", body, { batch_id: "batch-web-04" })
          }
        />
      }
    >
      {/* Hero Class Banner */}
      <ClassHeroBanner
        title="Web Development — Batch 04"
        lessonsLabel={`${webEnrollment?.lessons_completed ?? 24}/${
          webEnrollment?.lessons_total ?? 30
        } lessons`}
        nextLabel={`Next: Lesson ${nextLesson?.lesson_number ?? 25} · Express routing`}
        playHref={`/student/player/${nextLesson?.id ?? "lesson-25"}`}
      />

      {/* Continue lessons + Task progress donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-2">
        <Widget
          title="Continue lessons"
          countText={`${completedCount} completed`}
          actionLabel="View all"
          actionHref={`/student/player/${nextLesson?.id ?? "lesson-25"}`}
          className="lg:col-span-8"
        >
          <div className="space-y-2.5">
            {mernLessons.slice(0, 5).map((lesson) => {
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
          </div>
        </Widget>

        <div className="lg:col-span-4">
          <Donut
            title="Task progress"
            centerValue={`${webEnrollment?.progress_pct ?? 80}%`}
            centerLabel="On track"
            slices={[
              { name: "Completed", value: 64, color: "#2F5BFF" },
              { name: "In progress", value: 24, color: "#63CFF2" },
              { name: "Overdue", value: 12, color: "#E0435E" },
            ]}
          />
        </div>
      </div>

      {/* Other courses compact stacked mini-banners */}
      <div className="space-y-3">
        <h2 className="font-heading text-[18px] font-semibold text-ink">
          Other courses
        </h2>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {otherCourses.map((course, i) => {
            const first = lessons.find((l) => l.course_id === course.id);
            return (
              <MiniCourseBanner
                key={course.id}
                course={course}
                tint={tints[i % tints.length]}
                href={`/student/player/${first?.id ?? "lesson-25"}`}
              />
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
