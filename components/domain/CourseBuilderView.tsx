"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileText,
  Film,
  Code2,
  Plus,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { formatPKR } from "@/lib/mock-data";
import { Lesson, LessonType } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Badges";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";

export function CourseBuilderView({
  allowInstructorAssign = false,
}: {
  allowInstructorAssign?: boolean;
}) {
  const {
    courses,
    modules,
    lessons,
    profiles,
    searchQuery,
    toggleCourseStatus,
    assignCourseInstructor,
    addLessonToModule,
    updateLesson,
    deleteLesson,
    reorderLesson,
  } = useAppStore();

  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[1]?.id ?? courses[0]?.id
  );
  const [openModuleIds, setOpenModuleIds] = useState<string[]>([
    "mod-1",
    "mod-2",
    "mod-3",
    "mod-fe-1",
    "mod-ui-1",
    "mod-da-1",
    "mod-sec-1",
  ]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState("");
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  // Add / Edit form state
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<LessonType>("Video");
  const [lessonDuration, setLessonDuration] = useState("35 min");
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonOverview, setLessonOverview] = useState("");
  const [lessonResource, setLessonResource] = useState("");
  const [formError, setFormError] = useState("");

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0];
  const courseModules = modules
    .filter((m) => m.course_id === activeCourse.id)
    .sort((a, b) => a.order_index - b.order_index);

  const instructors = profiles.filter((p) => p.role === "instructor");
  const assignedInstructor = instructors.find(
    (p) => p.id === activeCourse.instructor_id
  );

  const toggleModule = (modId: string) => {
    setOpenModuleIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const openAddModal = (modId: string) => {
    setEditingLesson(null);
    setTargetModuleId(modId);
    setLessonTitle("");
    setLessonType("Video");
    setLessonDuration("35 min");
    setLessonVideoUrl("");
    setLessonOverview("");
    setLessonResource("");
    setFormError("");
    setAddModalOpen(true);
  };

  const openEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setTargetModuleId(lesson.module_id);
    setLessonTitle(lesson.title);
    setLessonType(lesson.type);
    setLessonDuration(lesson.duration);
    setLessonVideoUrl(lesson.video_url);
    setLessonOverview(lesson.overview);
    setLessonResource(lesson.resources[0]?.label ?? "");
    setFormError("");
    setAddModalOpen(true);
  };

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim()) {
      setFormError("Lesson title is required.");
      return;
    }
    if (editingLesson) {
      updateLesson(editingLesson.id, {
        title: lessonTitle.trim(),
        type: lessonType,
        duration: lessonDuration.trim() || "30 min",
        video_url: lessonVideoUrl.trim() || editingLesson.video_url,
        overview: lessonOverview.trim() || editingLesson.overview,
      });
    } else {
      addLessonToModule({
        course_id: activeCourse.id,
        module_id: targetModuleId || courseModules[0]?.id,
        title: lessonTitle.trim(),
        type: lessonType,
        duration: lessonDuration.trim() || "30 min",
        video_url: lessonVideoUrl.trim(),
        overview: lessonOverview.trim(),
        resource_label: lessonResource.trim() || undefined,
      });
    }
    setAddModalOpen(false);
  };

  const TypeIcon = ({ type }: { type: LessonType }) =>
    type === "Video" ? (
      <Film size={15} strokeWidth={1.75} />
    ) : type === "Code" ? (
      <Code2 size={15} strokeWidth={1.75} />
    ) : (
      <FileText size={15} strokeWidth={1.75} />
    );

  return (
    <div className="space-y-5">
      {/* Course selector pills */}
      <div className="flex flex-wrap items-center gap-2">
        {courses.map((c) => {
          const active = c.id === activeCourse.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCourseId(c.id)}
              className={`rounded-pill px-4 py-2 text-[14px] font-semibold transition-colors ${
                active
                  ? "bg-electric text-white"
                  : "bg-surface text-text hover:bg-electric-50"
              }`}
            >
              {c.title}
            </button>
          );
        })}
      </div>

      {/* Course Header Widget */}
      <Widget>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-row bg-electric-50 text-electric font-display font-bold text-[18px] flex items-center justify-center shrink-0">
              {activeCourse.category.slice(0, 3).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-[20px] font-semibold text-ink">
                  {activeCourse.title}
                </h2>
                <StatusPill
                  tone={
                    activeCourse.status === "Published" ? "mint" : "butter"
                  }
                >
                  {activeCourse.status}
                </StatusPill>
              </div>
              <p className="text-[14px] text-muted mt-1">
                {formatPKR(activeCourse.fee_pkr)} · {activeCourse.duration_label} ·{" "}
                {activeCourse.modules_count} modules ·{" "}
                {assignedInstructor?.full_name ?? "Unassigned"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {allowInstructorAssign && (
              <div className="w-52">
                <Select
                  label="Assign instructor"
                  hideLabel
                  value={activeCourse.instructor_id}
                  onChange={(e) =>
                    assignCourseInstructor(activeCourse.id, e.target.value)
                  }
                  options={instructors.map((ins) => ({
                    value: ins.id,
                    label: `Instructor: ${ins.full_name}`,
                  }))}
                />
              </div>
            )}
            <Button
              variant={
                activeCourse.status === "Published" ? "outline" : "electric"
              }
              size="sm"
              onClick={() => toggleCourseStatus(activeCourse.id)}
            >
              {activeCourse.status === "Published"
                ? "Switch to Draft"
                : "Publish course"}
            </Button>
            {courseModules[0] && (
              <Button
                variant="volt"
                size="sm"
                onClick={() => openAddModal(courseModules[0].id)}
              >
                <Plus size={16} strokeWidth={2} />
                Add lesson
              </Button>
            )}
          </div>
        </div>
      </Widget>

      {/* Modules Accordions */}
      <div className="space-y-4">
        {courseModules.map((mod) => {
          const isOpen = openModuleIds.includes(mod.id);
          const modLessons = lessons
            .filter((l) => l.module_id === mod.id)
            .filter((l) =>
              searchQuery
                ? l.title.toLowerCase().includes(searchQuery.toLowerCase())
                : true
            )
            .sort((a, b) => a.order_index - b.order_index);

          return (
            <Widget key={mod.id}>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleModule(mod.id)}
                  className="flex items-center gap-2.5 text-left font-heading text-[17px] font-semibold text-ink hover:text-electric"
                >
                  {isOpen ? (
                    <ChevronDown size={18} strokeWidth={1.75} />
                  ) : (
                    <ChevronRight size={18} strokeWidth={1.75} />
                  )}
                  <span>{mod.title}</span>
                  <span className="text-[13px] font-medium text-muted">
                    ({modLessons.length} lessons)
                  </span>
                </button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openAddModal(mod.id)}
                >
                  <Plus size={15} strokeWidth={1.75} />
                  Add to module
                </Button>
              </div>

              {isOpen && (
                <div className="mt-4 space-y-2.5">
                  {modLessons.length === 0 ? (
                    <p className="rounded-row bg-canvas px-4 py-4 text-[14px] text-muted">
                      No lessons in this module yet.
                    </p>
                  ) : (
                    modLessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-pill bg-surface text-ink text-[13px] font-bold inline-flex items-center justify-center shrink-0">
                            {lesson.lesson_number}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[15px] text-ink truncate">
                              {lesson.title}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 text-[13px] text-muted">
                              <span className="inline-flex items-center gap-1 rounded-pill bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-electric">
                                <TypeIcon type={lesson.type} />
                                {lesson.type}
                              </span>
                              <span>{lesson.duration}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Move ${lesson.title} up`}
                            disabled={idx === 0}
                            onClick={() => reorderLesson(lesson.id, "up")}
                            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 disabled:opacity-40"
                          >
                            <ArrowUp size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${lesson.title} down`}
                            disabled={idx === modLessons.length - 1}
                            onClick={() => reorderLesson(lesson.id, "down")}
                            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 disabled:opacity-40"
                          >
                            <ArrowDown size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${lesson.title}`}
                            onClick={() => openEditModal(lesson)}
                            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric"
                          >
                            <Edit3 size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${lesson.title}`}
                            onClick={() => deleteLesson(lesson.id)}
                            className="w-8 h-8 rounded-pill bg-surface text-rose inline-flex items-center justify-center hover:bg-rose-bg"
                          >
                            <Trash2 size={15} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </Widget>
          );
        })}
      </div>

      {/* Add / Edit Lesson Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={editingLesson ? "Edit lesson" : "Add lesson"}
        subtitle={activeCourse.title}
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <Input
            label="Lesson title"
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            placeholder="e.g. Middleware Error Boundaries"
            error={formError}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Content type"
              value={lessonType}
              onChange={(e) => setLessonType(e.target.value as LessonType)}
              options={[
                { value: "Video", label: "Video" },
                { value: "Notes", label: "Notes" },
                { value: "Code", label: "Code" },
              ]}
            />
            <Input
              label="Duration"
              value={lessonDuration}
              onChange={(e) => setLessonDuration(e.target.value)}
              placeholder="e.g. 40 min"
            />
          </div>
          <Input
            label="Video URL or recording file"
            value={lessonVideoUrl}
            onChange={(e) => setLessonVideoUrl(e.target.value)}
            placeholder="https://forgeline.edu.pk/streams/lesson-31"
          />
          {!editingLesson && (
            <Input
              label="Attached resource (optional)"
              value={lessonResource}
              onChange={(e) => setLessonResource(e.target.value)}
              placeholder="e.g. Lecture Slides & Starter ZIP"
            />
          )}
          <Textarea
            label="Overview"
            value={lessonOverview}
            onChange={(e) => setLessonOverview(e.target.value)}
            placeholder="What students will build or review in this session..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="electric">
              {editingLesson ? "Save lesson" : "Add lesson"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
