import { apiFetch } from "./client";
import { signUpload, putToSignedUrl } from "./uploads";
import { Scope } from "./scope";
import { Lesson, LessonResource } from "@/lib/types";
import { LessonFormInput } from "@/lib/validation/lessons";
import { validateFile } from "@/lib/validation/common";

export async function listLessons(
  scope: Scope,
  courseId?: string
): Promise<Lesson[]> {
  const res = courseId
    ? await apiFetch<{ data: Lesson[] }>(`/courses/${courseId}/lessons`)
    : await apiFetch<{ data: Lesson[] }>("/lessons");
  return res.data.sort((a, b) => a.order_index - b.order_index);
}

// Returns ALL lessons of a course the viewer may see the shell of — including
// Draft lessons — so the UI can render locked rows. Callers must check
// lesson.status/enrollment before allowing playback.
export async function listCourseLessonsForViewer(
  scope: Scope,
  courseId: string
): Promise<Lesson[]> {
  const res = await apiFetch<{ data: Lesson[] }>(`/courses/${courseId}/lessons`);
  return res.data.sort((a, b) => a.order_index - b.order_index);
}

export async function getLessonForStudent(
  scope: Scope,
  lessonId: string
): Promise<Lesson | null> {
  try {
    const res = await apiFetch<{ data: Lesson }>(`/lessons/${lessonId}`);
    return res.data;
  } catch {
    return null;
  }
}

export async function createLesson(
  scope: Scope,
  input: LessonFormInput & { module_id: string; course_id: string }
): Promise<Lesson> {
  const res = await apiFetch<{ data: Lesson }>("/lessons", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      video_source:
        input.video_source === "url"
          ? "url"
          : input.type === "Video"
          ? "file"
          : "none",
    }),
  });
  return res.data;
}

export async function updateLesson(
  scope: Scope,
  lessonId: string,
  patch: Partial<Lesson>
): Promise<Lesson> {
  const res = await apiFetch<{ data: Lesson }>(`/lessons/${lessonId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return res.data;
}

export async function deleteLesson(scope: Scope, lessonId: string): Promise<void> {
  await apiFetch(`/lessons/${lessonId}`, { method: "DELETE" });
}

export async function uploadLessonVideo(
  scope: Scope,
  lessonId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<Lesson> {
  const check = validateFile(file, "video");
  if (!check.ok) throw new Error(check.error);
  const sign = await signUpload({ kind: "video", file, lessonId });
  if (sign.mode === "proxy") {
    // Local dev storage — legacy multipart path.
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch<{ data: Lesson }>(`/lessons/${lessonId}/video`, {
      method: "POST",
      body: fd,
    });
    return res.data;
  }
  await putToSignedUrl(sign, file, onProgress);
  const res = await apiFetch<{ data: Lesson }>("/uploads/confirm", {
    method: "POST",
    body: JSON.stringify({
      kind: "video",
      bucket: sign.bucket,
      path: sign.path,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type || "application/octet-stream",
      lesson_id: lessonId,
    }),
  });
  return res.data;
}

export async function moveLesson(
  scope: Scope,
  lessonId: string,
  targetIndex: number
): Promise<void> {
  const lesson = await getLessonForStudent(scope, lessonId);
  if (!lesson) return;
  const siblings = (await listCourseLessonsForViewer(scope, lesson.course_id))
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const from = siblings.findIndex((l) => l.id === lessonId);
  if (from === -1) return;
  const clamped = Math.max(0, Math.min(siblings.length - 1, targetIndex));
  const [moved] = siblings.splice(from, 1);
  siblings.splice(clamped, 0, moved);
  await apiFetch(`/courses/${lesson.course_id}/lessons/reorder?module_id=${lesson.module_id}`, {
    method: "PATCH",
    body: JSON.stringify({ ordered_ids: siblings.map((l) => l.id) }),
  });
}

export async function reorderLesson(
  scope: Scope,
  lessonId: string,
  direction: "up" | "down"
): Promise<void> {
  const lesson = await getLessonForStudent(scope, lessonId);
  if (!lesson) return;
  const siblings = (await listCourseLessonsForViewer(scope, lesson.course_id))
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((l) => l.id === lessonId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  [siblings[idx], siblings[swapIdx]] = [siblings[swapIdx], siblings[idx]];
  await apiFetch(`/courses/${lesson.course_id}/lessons/reorder?module_id=${lesson.module_id}`, {
    method: "PATCH",
    body: JSON.stringify({ ordered_ids: siblings.map((l) => l.id) }),
  });
}

// Signed URL for an uploaded lesson video.
export async function lessonVideoUrl(
  scope: Scope,
  lessonId: string
): Promise<string | null> {
  const res = await apiFetch<{ data: { url: string } }>(
    `/lessons/${lessonId}/video-url`
  );
  return res.data.url;
}
