"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Lock,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  getLessonForStudent,
  lessonVideoUrl,
  listCourseLessonsForViewer,
} from "@/lib/api/lessons";
import { resourceFileUrl } from "@/lib/api/resources";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { parseVideoUrl } from "@/lib/validation/common";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";
import { HourTimeline } from "@/components/domain/DashboardItems";
import { ProgressBar } from "@/components/data/Progress";
import { Lesson, Module } from "@/lib/types";

export default function StudentPlayerPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const {
    modules,
    courses,
    enrollments,
    lessonProgress,
    markLessonComplete,
    pushToast,
    scope,
  } = useAppStore();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonState, setLessonState] = useState<"loading" | "locked" | "ready">(
    "loading"
  );
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLessonState("loading");
    (async () => {
      const found = await getLessonForStudent(scope, params.lessonId);
      if (cancelled) return;
      if (!found) {
        setLesson(null);
        setLessonState("locked");
        return;
      }
      setLesson(found);
      setLessonState("ready");
      setVideoSrc(null);
      if (found.video_source === "file") {
        lessonVideoUrl(scope, found.id)
          .then((url) => {
            if (!cancelled && url) setVideoSrc(url);
          })
          .catch(() => {});
      }
      const all = await listCourseLessonsForViewer(scope, found.course_id);
      if (!cancelled) setCourseLessons(all);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.lessonId, scope.userId]);

  const currentCourse = lesson
    ? courses.find((c) => c.id === lesson.course_id)
    : undefined;
  const courseModules: Module[] = modules
    .filter((m) => m.course_id === lesson?.course_id)
    .sort((a, b) => a.order_index - b.order_index);

  const enrollment = lesson
    ? enrollments.find(
        (e) => e.course_id === lesson.course_id && e.student_id === scope.userId
      )
    : undefined;

  // Only Published lessons are playable; drafts render locked in the list.
  const playableLessons = useMemo(
    () => courseLessons.filter((l) => l.status === "Published"),
    [courseLessons]
  );
  const currentIdx = playableLessons.findIndex((l) => l.id === lesson?.id);
  const prevLesson =
    currentIdx > 0 ? playableLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < playableLessons.length - 1
      ? playableLessons[currentIdx + 1]
      : null;

  const isCompleted = lessonProgress.some(
    (lp) => lp.lesson_id === lesson?.id && lp.status === "completed"
  );

  const [activeTab, setActiveTab] = useState("overview");
  const [notesByLesson, setNotesByLesson] = useState<Record<string, string>>({});
  const [openMods, setOpenMods] = useState<string[]>([]);

  useEffect(() => {
    if (courseModules.length && openMods.length === 0) {
      setOpenMods(courseModules.map((m) => m.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseModules.length]);

  const toggleMod = (id: string) => {
    setOpenMods((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const embed = lesson?.video_url ? parseVideoUrl(lesson.video_url) : null;

  const mediaPanel = () => {
    if (!lesson) return null;
    if (lesson.type !== "Video") {
      return (
        <div className="relative aspect-video rounded-panel bg-ink text-white overflow-hidden flex flex-col p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-pill bg-graphite px-3 py-1 text-[12px] font-semibold text-white/90">
              Lesson {lesson.lesson_number} · {lesson.type}
            </span>
            <span className="rounded-pill bg-volt text-ink px-3 py-1 text-[12px] font-bold">
              {lesson.duration}
            </span>
          </div>
          <div className="flex-1 flex items-start overflow-y-auto py-6">
            <div className="w-full">
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-volt mb-3">
                {lesson.type === "Code" ? "Code walkthrough" : "Reading notes"}
              </p>
              <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed text-white/90 max-w-[70ch]">
                {lesson.overview || "No content written for this lesson yet."}
              </pre>
            </div>
          </div>
        </div>
      );
    }
    if (lesson.video_source === "file" && (videoSrc ?? lesson.video_url)) {
      return (
        <div className="relative aspect-video rounded-panel bg-ink overflow-hidden">
          <video
            controls
            src={videoSrc ?? lesson.video_url}
            className="w-full h-full"
            preload="metadata"
          />
        </div>
      );
    }
    if (lesson.video_source === "url" && embed) {
      return (
        <div className="relative aspect-video rounded-panel bg-ink overflow-hidden">
          <iframe
            src={embed.embedUrl}
            title={`${lesson.title} video`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    return (
      <div className="relative aspect-video rounded-panel bg-ink text-white overflow-hidden flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Lock size={28} strokeWidth={1.5} className="text-white/60" />
        <p className="text-[15px] text-white/80 font-medium max-w-[40ch]">
          {lesson.video_source === "url" && lesson.video_url
            ? "This video link is not a valid YouTube or Vimeo URL."
            : "No video attached to this lesson yet."}
        </p>
      </div>
    );
  };

  if (lessonState === "loading") {
    return (
      <AppShell role="student" title="Course player">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8">
            <div className="aspect-video rounded-panel bg-surface animate-pulse" />
            <div className="mt-4 h-40 rounded-widget bg-surface animate-pulse" />
          </div>
          <div className="lg:col-span-4 h-64 rounded-widget bg-surface animate-pulse" />
        </div>
      </AppShell>
    );
  }

  if (lessonState === "locked" || !lesson) {
    return (
      <AppShell role="student" title="Locked lesson">
        <Widget title="Lesson unavailable">
          <div className="flex flex-col items-center text-center gap-4 py-10">
            <span className="w-14 h-14 rounded-pill bg-rose-bg text-rose inline-flex items-center justify-center">
              <Lock size={24} strokeWidth={1.75} />
            </span>
            <div className="space-y-1.5">
              <h2 className="font-heading text-[20px] font-semibold text-ink">
                This lesson is locked
              </h2>
              <p className="text-[15px] text-muted max-w-[46ch]">
                It is either still in draft or belongs to a course you are not
                enrolled in. Check your enrolments or contact your instructor.
              </p>
            </div>
            <Link href="/student/classes">
              <Button variant="electric">Back to my classes</Button>
            </Link>
          </div>
        </Widget>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="student"
      title={currentCourse?.title ?? "Course player"}
      rightWidget={
        <HourTimeline
          title="Session checkpoints"
          blocks={[
            {
              id: "cp-1",
              hour: "11:00",
              title: `Lesson ${lesson.lesson_number}: ${lesson.title}`,
              timeRange: lesson.duration,
              tone: isCompleted ? "mint" : "electric",
            },
            {
              id: "cp-2",
              hour: "14:00",
              title: "Download attached lab starter",
              timeRange: `${lesson.resources.length} files`,
              tone: "butter",
            },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Video & Tabs Column */}
        <div className="lg:col-span-8 space-y-4">
          {mediaPanel()}

          {/* Lesson Title + Progress + Actions */}
          <Widget>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-muted uppercase tracking-[0.06em]">
                  {courseModules.find((m) => m.id === lesson.module_id)?.title ??
                    "Module"}
                </p>
                <h2 className="font-heading text-[22px] font-semibold text-ink mt-1">
                  {lesson.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant={isCompleted ? "outline" : "volt"}
                  size="sm"
                  onClick={() => markLessonComplete(lesson.id)}
                >
                  <Check size={16} strokeWidth={2} />
                  {isCompleted ? "Completed" : "Mark as complete"}
                </Button>
                {prevLesson && (
                  <Link
                    href={`/student/player/${prevLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-canvas text-ink px-4 h-9 text-[14px] font-semibold hover:bg-electric-50"
                  >
                    <ArrowLeft size={15} strokeWidth={1.75} />
                    <span className="hidden sm:inline">Previous</span>
                  </Link>
                )}
                {nextLesson && (
                  <Link
                    href={`/student/player/${nextLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-electric text-white px-4 h-9 text-[14px] font-semibold hover:opacity-95 active:scale-[0.97]"
                  >
                    <span>Next lesson</span>
                    <ArrowRight size={15} strokeWidth={1.75} />
                  </Link>
                )}
              </div>
            </div>

            {/* Overall progress */}
            {enrollment && (
              <div className="mt-4 flex items-center gap-3">
                <div className="flex-1">
                  <ProgressBar
                    value={enrollment.progress_pct}
                    height="h-2.5"
                    aria-label={`Course progress ${enrollment.progress_pct} percent`}
                  />
                </div>
                <span className="text-[13px] font-semibold text-muted whitespace-nowrap">
                  {enrollment.lessons_completed}/{enrollment.lessons_total} lessons ·{" "}
                  {enrollment.progress_pct}%
                </span>
              </div>
            )}

            <div className="mt-5">
              <Tabs
                value={activeTab}
                onChange={setActiveTab}
                items={[
                  { id: "overview", label: "Overview" },
                  {
                    id: "resources",
                    label: "Resources",
                    badge: lesson.resources.length,
                  },
                  { id: "notes", label: "Notes" },
                ]}
              />

              <div className="mt-4">
                {activeTab === "overview" && (
                  <p className="text-[16px] text-text leading-relaxed max-w-[65ch]">
                    {lesson.overview}
                  </p>
                )}

                {activeTab === "resources" && (
                  <div className="flex flex-wrap gap-3">
                    {lesson.resources.length === 0 ? (
                      <p className="text-[15px] text-muted">
                        No downloadable files attached to this lesson.
                      </p>
                    ) : (
                      lesson.resources.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={async () => {
                            if (isSupabaseConfigured()) {
                              try {
                                const url = await resourceFileUrl(scope, lesson.id, res.id);
                                window.open(url, "_blank", "noopener");
                              } catch {
                                pushToast("Could not load this resource.", "rose");
                              }
                            } else {
                              pushToast(
                                `Downloading ${res.label} (${res.file_type})`,
                                "electric"
                              );
                            }
                          }}
                          className="inline-flex items-center gap-2.5 rounded-pill bg-canvas border border-line px-4 py-2 text-[14px] font-semibold text-ink hover:border-electric hover:text-electric transition-colors"
                        >
                          <Download size={15} strokeWidth={1.75} />
                          <span>{res.label}</span>
                          <StatusPill tone="electric">{res.file_type}</StatusPill>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {activeTab === "notes" && (
                  <div className="space-y-3">
                    <Textarea
                      label="Personal study notes"
                      value={notesByLesson[lesson.id] ?? ""}
                      onChange={(e) =>
                        setNotesByLesson((prev) => ({
                          ...prev,
                          [lesson.id]: e.target.value,
                        }))
                      }
                      placeholder="Write timestamps, code snippets, or questions for the 7 PM Q&A..."
                    />
                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() =>
                        pushToast("Study notes saved for this lesson.", "mint")
                      }
                    >
                      Save notes
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Widget>
        </div>

        {/* Right Module Accordion */}
        <Widget title="Course modules" className="lg:col-span-4">
          <div className="space-y-3">
            {courseModules.map((mod) => {
              const isOpen = openMods.includes(mod.id);
              const modLessons = courseLessons.filter(
                (l) => l.module_id === mod.id
              );
              return (
                <div key={mod.id} className="rounded-row bg-canvas p-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleMod(mod.id)}
                    className="w-full flex items-center justify-between gap-2 text-left text-[14px] font-semibold text-ink"
                  >
                    <span className="truncate">{mod.title}</span>
                    {isOpen ? (
                      <ChevronDown size={16} strokeWidth={1.75} />
                    ) : (
                      <ChevronRight size={16} strokeWidth={1.75} />
                    )}
                  </button>

                  {isOpen && (
                    <div className="mt-2.5 space-y-1.5">
                      {modLessons.map((les) => {
                        const locked = les.status !== "Published";
                        const active = les.id === lesson.id;
                        const done = lessonProgress.some(
                          (lp) =>
                            lp.lesson_id === les.id && lp.status === "completed"
                        );
                        const row = (
                          <>
                            <span className="truncate">
                              {les.lesson_number}. {les.title}
                            </span>
                            {locked ? (
                              <Lock size={13} strokeWidth={2} className="shrink-0 text-muted" />
                            ) : (
                              done && (
                                <span className="w-5 h-5 rounded-pill bg-mint text-white inline-flex items-center justify-center shrink-0">
                                  <Check size={12} strokeWidth={2.5} />
                                </span>
                              )
                            )}
                          </>
                        );
                        const cls = `w-full flex items-center justify-between gap-2 rounded-row px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-electric-50 text-electric font-semibold"
                            : locked
                            ? "bg-surface text-muted cursor-not-allowed"
                            : "bg-surface text-text hover:bg-electric-50/50"
                        }`;
                        return locked ? (
                          <div
                            key={les.id}
                            aria-disabled="true"
                            title="Locked — lesson is in draft"
                            className={cls}
                          >
                            {row}
                          </div>
                        ) : (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() =>
                              router.push(`/student/player/${les.id}`)
                            }
                            className={cls}
                          >
                            {row}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Widget>
      </div>
    </AppShell>
  );
}
