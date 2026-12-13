import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Enrollment, LessonProgress } from "@/lib/types";

export async function listLessonProgress(
  scope: Scope
): Promise<LessonProgress[]> {
  const res = await apiFetch<{ data: LessonProgress[] }>("/progress");
  return res.data;
}

export async function markLessonComplete(
  scope: Scope,
  lessonId: string
): Promise<{ progress: LessonProgress; enrollment?: Enrollment }> {
  const res = await apiFetch<{
    data: { progress: LessonProgress; enrollment?: Enrollment };
  }>(`/progress/lessons/${lessonId}/complete`, { method: "POST" });
  return res.data;
}
