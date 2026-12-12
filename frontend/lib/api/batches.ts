import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { Batch, Enrollment, Profile } from "@/lib/types";
import { NewBatchInput } from "@/lib/validation/schemas";

export async function listBatches(scope: Scope): Promise<Batch[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Batch[] }>("/batches");
    return res.data;
  }
  await apiDelay();
  if (scope.role === "admin") return [...db.batches];
  if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).batchIds);
    return db.batches.filter((b) => ids.has(b.id));
  }
  const batchIds = new Set(
    db.enrollments.filter((e) => e.student_id === scope.userId).map((e) => e.batch_id)
  );
  return db.batches.filter((b) => batchIds.has(b.id));
}

export async function createBatch(
  scope: Scope,
  input: NewBatchInput
): Promise<Batch> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Batch }>("/batches", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.data;
  }
  await apiDelay(450);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const batch: Batch = {
    id: `batch-${Date.now().toString(36)}`,
    name: input.name,
    course_id: input.course_id,
    instructor_id: input.instructor_id,
    start_date: input.start_date,
    timing: input.timing,
    capacity: input.capacity,
    student_count: 0,
    attendance_pct: 0,
    completion_pct: 0,
    is_active: true,
  };
  db.batches.unshift(batch);
  return batch;
}

export async function listBatchRoster(
  scope: Scope,
  batchId: string
): Promise<{ enrollment: Enrollment; profile: Profile }[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: { enrollment: Enrollment; profile: Profile }[] }>(
      `/batches/${batchId}/roster`
    );
    return res.data;
  }
  await apiDelay();
  const rows = db.enrollments
    .filter((e) => e.batch_id === batchId)
    .map((enrollment) => ({
      enrollment,
      profile: db.profiles.find((p) => p.id === enrollment.student_id)!,
    }))
    .filter((r) => r.profile);
  if (scope.role === "student") {
    return rows.filter((r) => r.enrollment.student_id === scope.userId);
  }
  if (scope.role === "instructor") {
    const batch = db.batches.find((b) => b.id === batchId);
    if (!batch || batch.instructor_id !== scope.userId) return [];
  }
  return rows;
}

export async function assignStudentToBatch(
  scope: Scope,
  batchId: string,
  studentId: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await apiFetch(`/batches/${batchId}/roster`, {
      method: "POST",
      body: JSON.stringify({ student_id: studentId }),
    });
    return;
  }
  await apiDelay(350);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const batch = db.batches.find((b) => b.id === batchId);
  const student = db.profiles.find((p) => p.id === studentId);
  if (!batch || !student) throw new Error("Batch or student not found.");
  const course = db.courses.find((c) => c.id === batch.course_id);
  const exists = db.enrollments.some(
    (e) => e.batch_id === batchId && e.student_id === studentId
  );
  if (exists) throw new Error("Student is already in this batch.");
  if (batch.student_count >= batch.capacity) {
    throw new Error("Batch is at capacity.");
  }
  db.enrollments.push({
    id: `enr-${Date.now().toString(36)}`,
    student_id: studentId,
    batch_id: batchId,
    course_id: batch.course_id,
    enrolled_at: "11 Dec 2026",
    progress_pct: 0,
    lessons_completed: 0,
    lessons_total: course
      ? db.lessons.filter((l) => l.course_id === course.id).length || 24
      : 24,
    level: "Beginner",
    attendance_pct: 0,
  });
  batch.student_count += 1;
  db.attendance.push({
    batch_id: batchId,
    student_id: studentId,
    sessions: [
      "01 Dec 2026",
      "04 Dec 2026",
      "07 Dec 2026",
      "09 Dec 2026",
      "11 Dec 2026",
      "13 Dec 2026",
    ].map((date) => ({ date, status: "unmarked" as const })),
  });
}

export async function removeStudentFromBatch(
  scope: Scope,
  batchId: string,
  studentId: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await apiFetch(`/batches/${batchId}/roster/${studentId}`, { method: "DELETE" });
    return;
  }
  await apiDelay(350);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const batch = db.batches.find((b) => b.id === batchId);
  const before = db.enrollments.length;
  db.enrollments = db.enrollments.filter(
    (e) => !(e.batch_id === batchId && e.student_id === studentId)
  );
  if (db.enrollments.length === before) return;
  if (batch) batch.student_count = Math.max(0, batch.student_count - 1);
  db.attendance = db.attendance.filter(
    (a) => !(a.batch_id === batchId && a.student_id === studentId)
  );
}
