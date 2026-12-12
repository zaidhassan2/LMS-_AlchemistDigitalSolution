import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { LessonResource } from "@/lib/types";

function assertCanEditLesson(scope: Scope, lessonId: string) {
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  const course = db.courses.find((c) => c.id === lesson.course_id);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "admin") return lesson;
  if (
    scope.role === "instructor" &&
    (course.instructor_id === scope.userId || course.created_by === scope.userId)
  ) {
    return lesson;
  }
  throw new Error("Forbidden");
}

export type ResourceInput = {
  label: string;
  file_type: LessonResource["file_type"];
  size: string;
  file?: File;
};

export async function attachResource(
  scope: Scope,
  lessonId: string,
  input: ResourceInput
): Promise<LessonResource> {
  if (isSupabaseConfigured()) {
    if (!input.file) throw new Error("A file is required to attach a resource.");
    const fd = new FormData();
    fd.append("file", input.file);
    fd.append("label", input.label);
    const res = await apiFetch<{ data: LessonResource }>(
      `/lessons/${lessonId}/resources`,
      { method: "POST", body: fd }
    );
    return res.data;
  }
  await apiDelay(350);
  const lesson = assertCanEditLesson(scope, lessonId);
  const resource: LessonResource = {
    id: `res-${Date.now().toString(36)}`,
    label: input.label,
    file_type: input.file_type,
    size: input.size,
  };
  lesson.resources.push(resource);
  return { ...resource };
}

export async function removeResource(
  scope: Scope,
  lessonId: string,
  resourceId: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await apiFetch(`/lessons/${lessonId}/resources/${resourceId}`, { method: "DELETE" });
    return;
  }
  await apiDelay(250);
  const lesson = assertCanEditLesson(scope, lessonId);
  lesson.resources = lesson.resources.filter((r) => r.id !== resourceId);
}

// Signed URL for a lesson resource download (real mode only).
export async function resourceFileUrl(
  scope: Scope,
  lessonId: string,
  resourceId: string
): Promise<string> {
  const res = await apiFetch<{ data: { url: string } }>(
    `/lessons/${lessonId}/resources/${resourceId}/url`
  );
  return res.data.url;
}
