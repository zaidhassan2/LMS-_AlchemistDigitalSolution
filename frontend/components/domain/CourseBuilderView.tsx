"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileText,
  Film,
  Code2,
  GripVertical,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import * as coursesApi from "@/lib/api/courses";
import * as lessonsApi from "@/lib/api/lessons";
import * as resourcesApi from "@/lib/api/resources";
import { Lesson, LessonResource, LessonType, Course } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  lessonSchema,
  validateLessonVideo,
  LessonFormInput,
} from "@/lib/validation/lessons";
import { validateFile } from "@/lib/validation/common";
import Image from "next/image";
import { formatPKR } from "@/lib/utils";

const RESOURCE_EXT_TO_TYPE: Record<string, LessonResource["file_type"]> = {
  ".pdf": "PDF",
  ".docx": "DOCX",
  ".pptx": "PPTX",
  ".zip": "ZIP",
};

function fileTypeFromName(name: string): LessonResource["file_type"] {
  const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
  return RESOURCE_EXT_TO_TYPE[ext] ?? "PDF";
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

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
    addLesson,
    updateLesson,
    deleteLesson,
    reorderLesson,
    moveLesson,
    createModule,
    renameModule,
    deleteModule,
    reorderModule,
    removeResource,
    createCourse,
    updateCourse,
    scope,
    refresh,
    pushToast,
  } = useAppStore();

  // Direct-to-Storage uploads run with a real progress indicator — they are
  // awaited here (not via the fire-and-forget store actions) so failures and
  // progress are visible in the builder.
  const [uploads, setUploads] = useState<
    Record<string, { label: string; pct: number }>
  >({});

  const trackUpload = (
    key: string,
    label: string,
    fn: (onProgress: (pct: number) => void) => Promise<unknown>
  ) => {
    setUploads((u) => ({ ...u, [key]: { label, pct: 0 } }));
    fn((pct) =>
      setUploads((u) =>
        u[key] ? { ...u, [key]: { ...u[key], pct } } : u
      )
    )
      .then(() => pushToast(`${label} uploaded.`, "mint"))
      .catch((err) =>
        pushToast(
          err instanceof Error && err.message
            ? err.message
            : "Upload failed. Please try again.",
          "rose"
        )
      )
      .finally(async () => {
        setUploads((u) => {
          const next = { ...u };
          delete next[key];
          return next;
        });
        await refresh();
      });
  };

  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[1]?.id ?? courses[0]?.id ?? ""
  );
  const [openModuleIds, setOpenModuleIds] = useState<string[]>([]);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [targetModuleId, setTargetModuleId] = useState("");
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<Lesson | null>(null);
  const [deleteModuleTarget, setDeleteModuleTarget] = useState<string | null>(null);
  const [renameModuleTarget, setRenameModuleTarget] = useState<string | null>(null);
  const [renameModuleTitle, setRenameModuleTitle] = useState("");
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [courseModalMode, setCourseModalMode] = useState<"create" | "edit" | null>(null);
  const [dragLessonId, setDragLessonId] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Lesson form state
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<LessonType>("Video");
  const [lessonDuration, setLessonDuration] = useState("30 min");
  const [videoSource, setVideoSource] = useState<"file" | "url">("url");
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonOverview, setLessonOverview] = useState("");
  const [lessonStatus, setLessonStatus] = useState<"Draft" | "Published">("Draft");
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const resourceInputRef = useRef<HTMLInputElement>(null);

  // Course form state
  const [courseForm, setCourseForm] = useState({
    title: "",
    category: "Development" as Course["category"],
    description: "",
    duration_label: "12 weeks",
    fee_pkr: "45000",
    instalments_count: "3",
    thumbnail_url: "",
  });
  const [courseThumbFile, setCourseThumbFile] = useState<File | null>(null);
  const [courseThumbPreview, setCourseThumbPreview] = useState<string>("");
  const [courseFormError, setCourseFormError] = useState("");
  const [courseSubmitting, setCourseSubmitting] = useState(false);
  const courseThumbRef = useRef<HTMLInputElement>(null);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0];
  const courseModules = modules
    .filter((m) => m.course_id === activeCourse?.id)
    .sort((a, b) => a.order_index - b.order_index);

  const instructors = profiles.filter((p) => p.role === "instructor");
  const assignedInstructor = instructors.find(
    (p) => p.id === activeCourse?.instructor_id
  );

  const toggleModule = (modId: string) => {
    setOpenModuleIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const resetLessonForm = () => {
    setLessonTitle("");
    setLessonType("Video");
    setLessonDuration("30 min");
    setVideoSource("url");
    setLessonVideoUrl("");
    setLessonOverview("");
    setLessonStatus("Draft");
    setResourceFile(null);
    setVideoFile(null);
    setFormError("");
  };

  const openAddModal = (modId: string) => {
    setEditingLesson(null);
    setTargetModuleId(modId);
    resetLessonForm();
    setLessonModalOpen(true);
  };

  const openEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setTargetModuleId(lesson.module_id);
    setLessonTitle(lesson.title);
    setLessonType(lesson.type);
    setLessonDuration(lesson.duration);
    setVideoSource(lesson.video_source === "file" ? "file" : "url");
    setLessonVideoUrl(lesson.video_source === "file" ? "" : lesson.video_url);
    setLessonOverview(lesson.overview);
    setLessonStatus(lesson.status);
    setResourceFile(null);
    setVideoFile(null);
    setFormError("");
    setLessonModalOpen(true);
  };

  const handleVideoFilePick = (file: File | null) => {
    if (!file) return;
    const check = validateFile(file, "video");
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError("");
    setVideoFile(file);
    setVideoSource("file");
  };

  const handleResourcePick = (file: File | null) => {
    if (!file) return;
    const check = validateFile(file, "resource");
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError("");
    setResourceFile(file);
  };

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !activeCourse) return;

    const videoErr =
      lessonType === "Video" && videoSource === "url"
        ? validateLessonVideo({ video_source: "url", video_url: lessonVideoUrl })
        : null;
    if (videoErr) {
      setFormError(videoErr);
      return;
    }

    const parsed = lessonSchema.safeParse({
      title: lessonTitle,
      type: lessonType,
      duration: lessonDuration,
      video_source: videoSource,
      video_url: videoSource === "url" ? lessonVideoUrl : "",
      overview: lessonOverview,
      status: lessonStatus,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the lesson fields.");
      return;
    }

    setSubmitting(true);
    const courseId = activeCourse.id;
    const moduleId = targetModuleId || courseModules[0]?.id || "";

    if (editingLesson) {
      updateLesson(editingLesson.id, {
        title: parsed.data.title,
        type: parsed.data.type,
        duration: parsed.data.duration || "30 min",
        overview: parsed.data.overview ?? "",
        status: parsed.data.status,
        ...(lessonType === "Video"
          ? {
              video_source: videoSource,
              video_url:
                parsed.data.video_source === "url"
                  ? parsed.data.video_url
                  : editingLesson.video_url,
            }
          : { video_source: "none" as const, video_url: "" }),
      });
      if (parsed.data.video_source === "url" && parsed.data.video_url) {
        // url already saved via updateLesson above
      }
      if (videoFile) {
        trackUpload(`video-${editingLesson.id}`, "Lesson video", (onProgress) =>
          lessonsApi.uploadLessonVideo(scope, editingLesson.id, videoFile, onProgress)
        );
      }
      if (resourceFile) {
        trackUpload(`res-${editingLesson.id}`, "Lesson resource", (onProgress) =>
          resourcesApi.attachResource(
            scope,
            editingLesson.id,
            {
              label: resourceFile.name,
              file_type: fileTypeFromName(resourceFile.name),
              size: formatBytes(resourceFile.size),
              file: resourceFile,
            },
            onProgress
          )
        );
      }
    } else {
      addLesson({
        ...parsed.data,
        module_id: moduleId,
        course_id: courseId,
      } as LessonFormInput & { module_id: string; course_id: string });
      // New lesson id is generated inside the service; attach extras via a
      // follow-up after refresh is not trivial, so store pending extras and
      // apply them on next render via effect below.
      pendingExtrasRef.current = {
        courseId,
        moduleId,
        title: parsed.data.title,
        videoFile,
        resourceFile,
      };
    }

    setTimeout(() => {
      setSubmitting(false);
      setLessonModalOpen(false);
      resetLessonForm();
    }, 600);
  };

  // Apply pending video/resource uploads once the refreshed lesson exists.
  const pendingExtrasRef = useRef<{
    courseId: string;
    moduleId: string;
    title: string;
    videoFile: File | null;
    resourceFile: File | null;
  } | null>(null);

  React.useEffect(() => {
    const pending = pendingExtrasRef.current;
    if (!pending) return;
    const created = lessons.find(
      (l) =>
        l.course_id === pending.courseId &&
        l.module_id === pending.moduleId &&
        l.title === pending.title &&
        !l.video_url &&
        l.status === "Draft"
    );
    if (!created) return;
    pendingExtrasRef.current = null;
    if (pending.videoFile) {
      trackUpload(`video-${created.id}`, "Lesson video", (onProgress) =>
        lessonsApi.uploadLessonVideo(scope, created.id, pending.videoFile!, onProgress)
      );
    }
    if (pending.resourceFile) {
      trackUpload(`res-${created.id}`, "Lesson resource", (onProgress) =>
        resourcesApi.attachResource(
          scope,
          created.id,
          {
            label: pending.resourceFile!.name,
            file_type: fileTypeFromName(pending.resourceFile!.name),
            size: formatBytes(pending.resourceFile!.size),
            file: pending.resourceFile!,
          },
          onProgress
        )
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons]);

  const openCourseModal = (mode: "create" | "edit") => {
    setCourseFormError("");
    if (mode === "edit" && activeCourse) {
      setCourseForm({
        title: activeCourse.title,
        category: activeCourse.category,
        description: activeCourse.description,
        duration_label: activeCourse.duration_label,
        fee_pkr: String(activeCourse.fee_pkr),
        instalments_count: String(activeCourse.instalments_count),
        thumbnail_url: activeCourse.thumbnail_url ?? "",
      });
      setCourseThumbPreview(activeCourse.thumbnail_url ?? "");
    } else {
      setCourseForm({
        title: "",
        category: "Development",
        description: "",
        duration_label: "12 weeks",
        fee_pkr: "45000",
        instalments_count: "3",
        thumbnail_url: "",
      });
      setCourseThumbPreview("");
    }
    setCourseThumbFile(null);
    setCourseModalMode(mode);
  };

  const handleCourseThumbPick = (file: File | null) => {
    if (!file) return;
    const check = validateFile(file, "image");
    if (!check.ok) {
      setCourseFormError(check.error);
      return;
    }
    setCourseFormError("");
    setCourseThumbFile(file);
    const reader = new FileReader();
    reader.onload = () => setCourseThumbPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (courseSubmitting || !activeCourse) return;
    if (!courseForm.title.trim() || courseForm.title.trim().length < 4) {
      setCourseFormError("Course title must be at least 4 characters.");
      return;
    }
    const fee = Number(courseForm.fee_pkr);
    const inst = Number(courseForm.instalments_count);
    if (!Number.isFinite(fee) || fee <= 0) {
      setCourseFormError("Fee must be a positive PKR amount.");
      return;
    }
    if (!Number.isInteger(inst) || inst < 1 || inst > 12) {
      setCourseFormError("Instalments must be between 1 and 12.");
      return;
    }
    setCourseFormError("");
    setCourseSubmitting(true);

    const thumb = courseThumbFile
      ? undefined
      : courseThumbPreview || courseForm.thumbnail_url || undefined;
    void (async () => {
      try {
        if (courseModalMode === "create") {
          const created = await coursesApi.createCourse(scope, {
            title: courseForm.title.trim(),
            category: courseForm.category,
            description: courseForm.description.trim() || "Course description coming soon.",
            duration_label: courseForm.duration_label.trim() || "12 weeks",
            fee_pkr: fee,
            instalments_count: inst,
            thumbnail_url: thumb,
          });
          if (courseThumbFile) {
            await coursesApi.uploadCourseThumbnail(scope, created.id, courseThumbFile);
          }
        } else {
          await coursesApi.updateCourse(scope, activeCourse.id, {
            title: courseForm.title.trim(),
            description: courseForm.description.trim(),
            duration_label: courseForm.duration_label.trim(),
            fee_pkr: fee,
            instalments_count: inst,
            thumbnail_url: thumb,
          });
          if (courseThumbFile) {
            await coursesApi.uploadCourseThumbnail(scope, activeCourse.id, courseThumbFile);
          }
        }
        await refresh();
      } catch (e) {
        setCourseFormError(e instanceof Error ? e.message : "Could not save course.");
      } finally {
        setCourseSubmitting(false);
        setCourseModalMode(null);
      }
    })();
  };

  const TypeIcon = ({ type }: { type: LessonType }) =>
    type === "Video" ? (
      <Film size={15} strokeWidth={1.75} />
    ) : type === "Code" ? (
      <Code2 size={15} strokeWidth={1.75} />
    ) : (
      <FileText size={15} strokeWidth={1.75} />
    );

  if (!activeCourse) {
    return (
      <Widget title="Course builder">
        <p className="text-[15px] text-muted">
          No courses available for your role yet.
        </p>
      </Widget>
    );
  }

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
        <Button variant="outline" size="sm" onClick={() => openCourseModal("create")}>
          <Plus size={15} strokeWidth={2} />
          New course
        </Button>
      </div>

      {/* Course Header Widget */}
      <Widget>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="relative w-20 h-20 rounded-row overflow-hidden bg-electric-50 shrink-0">
              {activeCourse.thumbnail_url ? (
                <Image
                  src={activeCourse.thumbnail_url}
                  alt={`${activeCourse.title} thumbnail`}
                  fill
                  sizes="80px"
                  className="object-cover"
                  unoptimized={activeCourse.thumbnail_url.startsWith("data:")}
                />
              ) : (
                <span className="w-full h-full font-display font-bold text-[18px] text-electric flex items-center justify-center">
                  {activeCourse.category.slice(0, 3).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-[20px] font-semibold text-ink">
                  {activeCourse.title}
                </h2>
                <StatusPill
                  tone={activeCourse.status === "Published" ? "mint" : "butter"}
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
            <Button variant="outline" size="sm" onClick={() => openCourseModal("edit")}>
              <Pencil size={15} strokeWidth={1.75} />
              Edit course
            </Button>
            <Button
              variant={activeCourse.status === "Published" ? "outline" : "electric"}
              size="sm"
              onClick={() => toggleCourseStatus(activeCourse.id)}
            >
              {activeCourse.status === "Published" ? "Switch to Draft" : "Publish course"}
            </Button>
            {courseModules[0] && (
              <Button variant="volt" size="sm" onClick={() => openAddModal(courseModules[0].id)}>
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
          const modIndex = courseModules.findIndex((m) => m.id === mod.id);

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

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move module ${mod.title} up`}
                    disabled={modIndex === 0}
                    onClick={() => reorderModule(mod.id, "up")}
                    className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move module ${mod.title} down`}
                    disabled={modIndex === courseModules.length - 1}
                    onClick={() => reorderModule(mod.id, "down")}
                    className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 disabled:opacity-40"
                  >
                    <ArrowDown size={15} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Rename module ${mod.title}`}
                    onClick={() => {
                      setRenameModuleTarget(mod.id);
                      setRenameModuleTitle(mod.title);
                    }}
                    className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric"
                  >
                    <Edit3 size={15} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete module ${mod.title}`}
                    onClick={() => setDeleteModuleTarget(mod.id)}
                    className="w-8 h-8 rounded-pill bg-surface text-rose inline-flex items-center justify-center hover:bg-rose-bg"
                  >
                    <Trash2 size={15} strokeWidth={1.75} />
                  </button>
                  <Button variant="ghost" size="sm" onClick={() => openAddModal(mod.id)}>
                    <Plus size={15} strokeWidth={1.75} />
                    Add to module
                  </Button>
                </div>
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
                        draggable
                        onDragStart={() => setDragLessonId(lesson.id)}
                        onDragEnd={() => {
                          setDragLessonId(null);
                          setDragOverIndex(null);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverIndex(idx);
                        }}
                        onDrop={() => {
                          if (dragLessonId && dragOverIndex !== null) {
                            moveLesson(dragLessonId, dragOverIndex);
                          }
                          setDragLessonId(null);
                          setDragOverIndex(null);
                        }}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-row px-4 py-3 transition-colors ${
                          dragOverIndex === idx && dragLessonId !== lesson.id
                            ? "bg-electric-50"
                            : "bg-canvas"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            draggable
                            aria-label={`Drag to reorder ${lesson.title}`}
                            className="cursor-grab text-muted hover:text-ink shrink-0"
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragLessonId(lesson.id);
                            }}
                          >
                            <GripVertical size={16} strokeWidth={1.75} />
                          </span>
                          <span className="w-8 h-8 rounded-pill bg-surface text-ink text-[13px] font-bold inline-flex items-center justify-center shrink-0">
                            {lesson.lesson_number}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[15px] text-ink truncate">
                              {lesson.title}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 text-[13px] text-muted flex-wrap">
                              <span className="inline-flex items-center gap-1 rounded-pill bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-electric">
                                <TypeIcon type={lesson.type} />
                                {lesson.type}
                              </span>
                              <span>{lesson.duration}</span>
                              {lesson.video_source === "file" && (
                                <span className="inline-flex items-center gap-1 rounded-pill bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-text">
                                  <Upload size={11} strokeWidth={2} />
                                  Uploaded video
                                </span>
                              )}
                              {lesson.resources.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-[12px]">
                                  <Paperclip size={11} strokeWidth={2} />
                                  {lesson.resources.length} resource
                                  {lesson.resources.length === 1 ? "" : "s"}
                                </span>
                              )}
                              <StatusPill
                                tone={lesson.status === "Published" ? "mint" : "butter"}
                              >
                                {lesson.status}
                              </StatusPill>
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
                            aria-label={
                              lesson.status === "Published"
                                ? `Unpublish ${lesson.title}`
                                : `Publish ${lesson.title}`
                            }
                            onClick={() =>
                              updateLesson(lesson.id, {
                                status:
                                  lesson.status === "Published"
                                    ? "Draft"
                                    : "Published",
                              })
                            }
                            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-mint-bg hover:text-mint"
                          >
                            <Check size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${lesson.title}`}
                            onClick={() => setDeleteLessonTarget(lesson)}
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

        {/* Add module row */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center rounded-widget bg-surface px-4 py-3.5">
          <div className="flex-1">
            <Input
              label="New module title"
              hideLabel
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              placeholder="e.g. Module 04 · Deployment"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={newModuleTitle.trim().length < 3}
            onClick={() => {
              createModule(activeCourse.id, newModuleTitle.trim());
              setNewModuleTitle("");
            }}
          >
            <Plus size={15} strokeWidth={2} />
            Add module
          </Button>
        </div>
      </div>

      {/* Lesson Add/Edit Modal */}
      <Modal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={editingLesson ? "Edit lesson" : "Add lesson"}
        subtitle={activeCourse.title}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Module"
              value={targetModuleId || courseModules[0]?.id || ""}
              onChange={(e) => setTargetModuleId(e.target.value)}
              options={courseModules.map((m) => ({
                value: m.id,
                label: m.title,
              }))}
              disabled={Boolean(editingLesson)}
            />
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
          </div>
          <Input
            label="Lesson title"
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            placeholder="e.g. Middleware Error Boundaries"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Duration"
              value={lessonDuration}
              onChange={(e) => setLessonDuration(e.target.value)}
              placeholder="e.g. 40 min"
            />
            <Select
              label="Status"
              value={lessonStatus}
              onChange={(e) =>
                setLessonStatus(e.target.value as "Draft" | "Published")
              }
              options={[
                { value: "Draft", label: "Draft" },
                { value: "Published", label: "Published" },
              ]}
            />
          </div>

          {lessonType === "Video" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Chip active={videoSource === "file"} onClick={() => setVideoSource("file")}>
                  Upload file
                </Chip>
                <Chip active={videoSource === "url"} onClick={() => setVideoSource("url")}>
                  Unlisted video URL
                </Chip>
              </div>
              {videoSource === "url" ? (
                <Input
                  label="YouTube or Vimeo URL (https)"
                  type="url"
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              ) : (
                <div>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => handleVideoFilePick(e.target.files?.[0] ?? null)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => videoInputRef.current?.click()}
                  >
                    <Upload size={15} strokeWidth={1.75} />
                    {videoFile ? videoFile.name : "Choose video file (MP4/WebM ≤ 50 MB)"}
                  </Button>
                  {videoFile && (
                    <button
                      type="button"
                      onClick={() => setVideoFile(null)}
                      className="ml-2 text-[13px] font-semibold text-rose hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <Textarea
            label="Overview"
            value={lessonOverview}
            onChange={(e) => setLessonOverview(e.target.value)}
            placeholder="What students will build or review in this session..."
          />

          {/* Resources */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-semibold text-ink">Resources</p>
              {editingLesson && editingLesson.resources.length > 0 && (
                <span className="text-[12px] text-muted">
                  {editingLesson.resources.length} attached
                </span>
              )}
            </div>
            {editingLesson && editingLesson.resources.length > 0 && (
              <div className="space-y-1.5">
                {editingLesson.resources.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-2 rounded-row bg-canvas px-3 py-2"
                  >
                    <span className="text-[13px] font-medium text-text truncate">
                      {res.label} · {res.file_type} · {res.size}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove resource ${res.label}`}
                      onClick={() => removeResource(editingLesson.id, res.id)}
                      className="w-7 h-7 rounded-pill text-rose hover:bg-rose-bg inline-flex items-center justify-center shrink-0"
                    >
                      <X size={13} strokeWidth={2} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              ref={resourceInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,.zip"
              className="hidden"
              onChange={(e) => handleResourcePick(e.target.files?.[0] ?? null)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => resourceInputRef.current?.click()}
            >
              <Paperclip size={15} strokeWidth={1.75} />
              {resourceFile ? resourceFile.name : "Attach PDF / DOCX / PPTX / ZIP (≤ 20 MB)"}
            </Button>
          </div>

          {formError && (
            <p role="alert" className="text-[14px] font-medium text-rose">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setLessonModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={submitting}>
              {submitting
                ? "Saving…"
                : editingLesson
                ? "Save lesson"
                : "Add lesson"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Course create/edit modal */}
      <Modal
        open={courseModalMode !== null}
        onClose={() => setCourseModalMode(null)}
        title={courseModalMode === "create" ? "New course" : "Edit course"}
        subtitle="Course details shown to students and on the landing page"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <Input
            label="Course title"
            value={courseForm.title}
            onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
            placeholder="e.g. Backend Engineering with Node.js"
          />
          <Textarea
            label="Description"
            value={courseForm.description}
            onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
            placeholder="What students will learn and build..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={courseForm.category}
              onChange={(e) =>
                setCourseForm({
                  ...courseForm,
                  category: e.target.value as Course["category"],
                })
              }
              options={[
                { value: "Development", label: "Development" },
                { value: "Design", label: "Design" },
                { value: "Data", label: "Data" },
                { value: "Security", label: "Security" },
              ]}
            />
            <Input
              label="Duration"
              value={courseForm.duration_label}
              onChange={(e) =>
                setCourseForm({ ...courseForm, duration_label: e.target.value })
              }
              placeholder="e.g. 12 weeks"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Fee (PKR)"
              type="number"
              min={1}
              value={courseForm.fee_pkr}
              onChange={(e) => setCourseForm({ ...courseForm, fee_pkr: e.target.value })}
            />
            <Input
              label="Instalments"
              type="number"
              min={1}
              max={12}
              value={courseForm.instalments_count}
              onChange={(e) =>
                setCourseForm({ ...courseForm, instalments_count: e.target.value })
              }
            />
          </div>

          {/* Thumbnail upload with preview */}
          <div>
            <p className="text-[13px] font-semibold text-text mb-1.5">
              Thumbnail (JPG/PNG/WebP ≤ 2 MB)
            </p>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-row bg-canvas overflow-hidden shrink-0 flex items-center justify-center">
                {courseThumbPreview ? (
                  <Image
                    src={courseThumbPreview}
                    alt="Course thumbnail preview"
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                    unoptimized={courseThumbPreview.startsWith("data:")}
                  />
                ) : (
                  <Film size={18} strokeWidth={1.5} className="text-muted" />
                )}
              </div>
              <input
                ref={courseThumbRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleCourseThumbPick(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => courseThumbRef.current?.click()}
              >
                <Upload size={15} strokeWidth={1.75} />
                {courseThumbFile ? courseThumbFile.name : "Upload thumbnail"}
              </Button>
            </div>
          </div>

          {courseFormError && (
            <p role="alert" className="text-[14px] font-medium text-rose">
              {courseFormError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setCourseModalMode(null)}
              disabled={courseSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={courseSubmitting}>
              {courseSubmitting
                ? "Saving…"
                : courseModalMode === "create"
                ? "Create course"
                : "Save changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rename module modal */}
      <Modal
        open={renameModuleTarget !== null}
        onClose={() => setRenameModuleTarget(null)}
        title="Rename module"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renameModuleTarget && renameModuleTitle.trim().length >= 3) {
              renameModule(renameModuleTarget, renameModuleTitle.trim());
            }
            setRenameModuleTarget(null);
          }}
          className="space-y-4"
        >
          <Input
            label="Module title"
            value={renameModuleTitle}
            onChange={(e) => setRenameModuleTitle(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRenameModuleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="electric">
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteLessonTarget !== null}
        onClose={() => setDeleteLessonTarget(null)}
        onConfirm={() => {
          if (deleteLessonTarget) deleteLesson(deleteLessonTarget.id);
          setDeleteLessonTarget(null);
        }}
        title="Delete lesson"
        itemName={deleteLessonTarget?.title ?? "this lesson"}
      />
      <ConfirmDialog
        open={deleteModuleTarget !== null}
        onClose={() => setDeleteModuleTarget(null)}
        onConfirm={() => {
          if (deleteModuleTarget) {
            deleteModule(deleteModuleTarget);
            setOpenModuleIds((prev) => prev.filter((id) => id !== deleteModuleTarget));
          }
          setDeleteModuleTarget(null);
        }}
        title="Delete module"
        itemName={
          modules.find((m) => m.id === deleteModuleTarget)?.title ?? "this module"
        }
      />

      {/* Upload progress — large files go direct to Storage */}
      {Object.keys(uploads).length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 w-72 rounded-widget border border-line bg-surface p-4 shadow-lg space-y-3">
          <p className="text-[13px] font-semibold text-ink">Uploading files</p>
          {Object.entries(uploads).map(([key, u]) => (
            <div key={key}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[12px] font-medium text-muted truncate">
                  {u.label}
                </span>
                <span className="text-[12px] font-bold text-ink">{u.pct}%</span>
              </div>
              <div className="h-1.5 rounded-pill bg-canvas overflow-hidden">
                <div
                  className="h-full rounded-pill bg-electric transition-all"
                  style={{ width: `${u.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

