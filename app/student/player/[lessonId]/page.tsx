"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Pause,
  Play,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";
import { HourTimeline } from "@/components/domain/DashboardItems";

export default function StudentPlayerPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const {
    lessons,
    modules,
    courses,
    lessonProgress,
    markLessonComplete,
    pushToast,
  } = useAppStore();

  const currentLesson =
    lessons.find((l) => l.id === params.lessonId) ?? lessons[0];
  const currentCourse = courses.find((c) => c.id === currentLesson.course_id);
  const courseModules = modules
    .filter((m) => m.course_id === currentLesson.course_id)
    .sort((a, b) => a.order_index - b.order_index);
  const courseLessons = lessons
    .filter((l) => l.course_id === currentLesson.course_id)
    .sort((a, b) => a.order_index - b.order_index);

  const currentIdx = courseLessons.findIndex((l) => l.id === currentLesson.id);
  const nextLesson =
    currentIdx >= 0 && currentIdx < courseLessons.length - 1
      ? courseLessons[currentIdx + 1]
      : null;

  const isCompleted = lessonProgress.some(
    (lp) => lp.lesson_id === currentLesson.id && lp.status === "completed"
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [notesByLesson, setNotesByLesson] = useState<Record<string, string>>(
    {}
  );
  const [openMods, setOpenMods] = useState<string[]>(
    courseModules.map((m) => m.id)
  );

  const toggleMod = (id: string) => {
    setOpenMods((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <AppShell
      role="student"
      title={currentCourse?.title ?? "Course Player"}
      rightWidget={
        <HourTimeline
          title="Session checkpoints"
          blocks={[
            {
              id: "cp-1",
              hour: "11:00",
              title: `Lesson ${currentLesson.lesson_number}: ${currentLesson.title}`,
              timeRange: currentLesson.duration,
              tone: isCompleted ? "mint" : "electric",
            },
            {
              id: "cp-2",
              hour: "14:00",
              title: "Download attached lab starter",
              timeRange: `${currentLesson.resources.length} files`,
              tone: "butter",
            },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Video & Tabs Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* 16:9 Video Player */}
          <div className="relative aspect-video rounded-panel bg-ink text-white overflow-hidden flex flex-col justify-between p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-pill bg-graphite px-3 py-1 text-[12px] font-semibold text-white/90">
                Lesson {currentLesson.lesson_number} · {currentLesson.type}
              </span>
              <span className="rounded-pill bg-volt text-ink px-3 py-1 text-[12px] font-bold">
                {currentLesson.duration}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center text-center gap-4 my-auto">
              <button
                type="button"
                aria-label={isPlaying ? "Pause lesson video" : "Play lesson video"}
                onClick={() => setIsPlaying((p) => !p)}
                className="w-16 h-16 rounded-pill bg-volt text-ink inline-flex items-center justify-center hover:scale-105 active:scale-[0.97] transition-transform"
              >
                {isPlaying ? (
                  <Pause size={26} strokeWidth={2} fill="currentColor" />
                ) : (
                  <Play size={26} strokeWidth={2} fill="currentColor" />
                )}
              </button>
              <p className="text-[14px] text-white/80 font-medium">
                {isPlaying
                  ? "Playing recorded batch lecture · 1080p PKT stream"
                  : "Press play to resume recorded lecture"}
              </p>
            </div>

            {/* Scrubber bar */}
            <div className="space-y-2">
              <div className="h-1.5 w-full rounded-pill bg-white/20 overflow-hidden">
                <div
                  className={`h-full rounded-pill bg-volt transition-all duration-300 ${
                    isPlaying ? "w-2/3" : "w-1/3"
                  }`}
                />
              </div>
              <div className="flex items-center justify-between text-[12px] text-white/70">
                <span>{isPlaying ? "24:10" : "12:45"}</span>
                <span>{currentLesson.duration}</span>
              </div>
            </div>
          </div>

          {/* Lesson Title + Complete / Next Actions */}
          <Widget>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-muted uppercase tracking-[0.06em]">
                  {modules.find((m) => m.id === currentLesson.module_id)
                    ?.title ?? "Module"}
                </p>
                <h2 className="font-heading text-[22px] font-semibold text-ink mt-1">
                  {currentLesson.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant={isCompleted ? "outline" : "volt"}
                  size="sm"
                  onClick={() => markLessonComplete(currentLesson.id)}
                >
                  <Check size={16} strokeWidth={2} />
                  {isCompleted ? "Completed" : "Mark as complete"}
                </Button>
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

            <div className="mt-5">
              <Tabs
                value={activeTab}
                onChange={setActiveTab}
                items={[
                  { id: "overview", label: "Overview" },
                  {
                    id: "resources",
                    label: "Resources",
                    badge: currentLesson.resources.length,
                  },
                  { id: "notes", label: "Notes" },
                ]}
              />

              <div className="mt-4">
                {activeTab === "overview" && (
                  <p className="text-[16px] text-text leading-relaxed max-w-[65ch]">
                    {currentLesson.overview}
                  </p>
                )}

                {activeTab === "resources" && (
                  <div className="flex flex-wrap gap-3">
                    {currentLesson.resources.length === 0 ? (
                      <p className="text-[15px] text-muted">
                        No downloadable files attached to this lesson.
                      </p>
                    ) : (
                      currentLesson.resources.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() =>
                            pushToast(
                              `Downloaded ${res.label} (${res.file_type})`,
                              "electric"
                            )
                          }
                          className="inline-flex items-center gap-2.5 rounded-pill bg-canvas border border-line px-4 py-2 text-[14px] font-semibold text-ink hover:border-electric hover:text-electric transition-colors"
                        >
                          <Download size={15} strokeWidth={1.75} />
                          <span>{res.label}</span>
                          <StatusPill tone="electric">
                            {res.file_type}
                          </StatusPill>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {activeTab === "notes" && (
                  <div className="space-y-3">
                    <Textarea
                      label="Personal study notes"
                      value={notesByLesson[currentLesson.id] ?? ""}
                      onChange={(e) =>
                        setNotesByLesson((prev) => ({
                          ...prev,
                          [currentLesson.id]: e.target.value,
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
                        const active = les.id === currentLesson.id;
                        const done = lessonProgress.some(
                          (lp) =>
                            lp.lesson_id === les.id && lp.status === "completed"
                        );
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() =>
                              router.push(`/student/player/${les.id}`)
                            }
                            className={`w-full flex items-center justify-between gap-2 rounded-row px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                              active
                                ? "bg-electric-50 text-electric font-semibold"
                                : "bg-surface text-text hover:bg-electric-50/50"
                            }`}
                          >
                            <span className="truncate">
                              {les.lesson_number}. {les.title}
                            </span>
                            {done && (
                              <span className="w-5 h-5 rounded-pill bg-mint text-white inline-flex items-center justify-center shrink-0">
                                <Check size={12} strokeWidth={2.5} />
                              </span>
                            )}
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
