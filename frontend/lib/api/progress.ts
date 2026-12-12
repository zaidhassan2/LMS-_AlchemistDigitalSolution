import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Enrollment, LessonProgress } from "@/lib/types";

export async function listLessonProgress(
  scope: Scope
): Promise<LessonProgress[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: LessonProgress[] }>("/progress");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "student") {
    return db.lessonProgress
      .filter((p) => p.student_id === scope.userId)
      .map((p) => ({ ...p }));
  }
  if (scope.role === "instructor") {
    const studentIds = new Set(
      db.enrollments
        .filter(
          (e) =>
            db.batches.some(
              (b) => b.id === e.batch_id && b.instructor_id === scope.userId
            ) ||
            db.courses.some(
              (c) => c.id === e.course_id && c.instructor_id === scope.userId
            )
        )
        .map((e) => e.student_id)
    );
    return db.lessonProgress.filter((p) => studentIds.has(p.student_id));
  }
  return db.lessonProgress.map((p) => ({ ...p }));
}

export async function markLessonComplete(
  scope: Scope,
  lessonId: string
): Promise<{ progress: LessonProgress; enrollment?: Enrollment }> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{
      data: { progress: LessonProgress; enrollment?: Enrollment };
    }>(`/progress/lessons/${lessonId}/complete`, { method: "POST" });
    return res.data;
  }
  await apiDelay(300);
  if (scope.role !== "student") throw new Error("Forbidden");
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  const enrolled = db.enrollments.some(
    (e) => e.student_id === scope.userId && e.course_id === lesson.course_id
  );
  if (!enrolled) throw new Error("Not enrolled in this course.");

  let lp = db.lessonProgress.find(
    (p) => p.student_id === scope.userId && p.lesson_id === lessonId
  );
  if (!lp) {
    lp = {
      id: `lp-${Date.now().toString(36)}`,
      student_id: scope.userId,
      lesson_id: lessonId,
      status: "completed",
      completed_at: "11 Dec 2026",
    };
    db.lessonProgress.push(lp);
  } else {
    lp.status = "completed";
    lp.completed_at = lp.completed_at ?? "11 Dec 2026";
  }

  const enr = db.enrollments.find(
    (e) => e.student_id === scope.userId && e.course_id === lesson.course_id
  );
  if (enr) {
    const completedCount = db.lessonProgress.filter(
      (p) =>
        p.student_id === scope.userId &&
        p.status === "completed" &&
        db.lessons.find((l) => l.id === p.lesson_id)?.course_id === enr.course_id
    ).length;
    enr.lessons_completed = Math.min(enr.lessons_total, completedCount);
    enr.progress_pct = Math.round(
      (enr.lessons_completed / Math.max(1, enr.lessons_total)) * 100
    );
  }
  return { progress: { ...lp }, enrollment: enr ? { ...enr } : undefined };
}
