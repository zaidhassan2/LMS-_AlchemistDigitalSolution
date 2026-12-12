import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate, toTitle } from "../utils/format";
import type { NewBatchInput } from "../validation/schemas";
import type { ProfileDTO } from "./students";
import { toProfileDTO } from "./students";

type Db = SupabaseClient;

export interface BatchDTO {
  id: string;
  name: string;
  course_id: string;
  instructor_id: string;
  start_date: string;
  timing: string;
  capacity: number;
  student_count: number;
  attendance_pct: number;
  completion_pct: number;
  is_active: boolean;
}

export interface EnrollmentDTO {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  enrolled_at: string;
  progress_pct: number;
  lessons_completed: number;
  lessons_total: number;
  level: string;
  attendance_pct: number;
}

export function toBatchDTO(r: Record<string, unknown>): BatchDTO {
  return {
    id: r.id as string,
    name: r.name as string,
    course_id: r.course_id as string,
    instructor_id: r.instructor_id as string,
    start_date: displayDate(r.start_date as string),
    timing: (r.timing as string) ?? "",
    capacity: (r.capacity as number) ?? 0,
    student_count: (r.student_count as number) ?? 0,
    attendance_pct: (r.attendance_pct as number) ?? 0,
    completion_pct: (r.completion_pct as number) ?? 0,
    is_active: Boolean(r.is_active),
  };
}

export function toEnrollmentDTO(r: Record<string, unknown>): EnrollmentDTO {
  return {
    id: r.id as string,
    student_id: r.student_id as string,
    batch_id: r.batch_id as string,
    course_id: r.course_id as string,
    enrolled_at: displayDate(r.enrolled_at as string),
    progress_pct: (r.progress_pct as number) ?? 0,
    lessons_completed: (r.lessons_completed as number) ?? 0,
    lessons_total: (r.lessons_total as number) ?? 0,
    level: toTitle((r.level as string) ?? "beginner"),
    attendance_pct: (r.attendance_pct as number) ?? 0,
  };
}

export async function listBatches(db: Db, role: Role, userId: string): Promise<BatchDTO[]> {
  let q = db.from("batches").select("*").order("created_at", { ascending: false });
  if (role === "instructor") q = q.eq("instructor_id", userId);
  if (role === "student") {
    const { data: enr } = await db.from("enrollments").select("batch_id").eq("student_id", userId);
    const ids = Array.from(new Set((enr ?? []).map((e) => e.batch_id)));
    if (!ids.length) return [];
    q = q.in("id", ids);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(toBatchDTO);
}

export async function createBatch(db: Db, input: NewBatchInput): Promise<BatchDTO> {
  const { data, error } = await db
    .from("batches")
    .insert({
      name: input.name,
      course_id: input.course_id,
      instructor_id: input.instructor_id,
      start_date: input.start_date,
      timing: input.timing,
      capacity: input.capacity,
    })
    .select()
    .single();
  if (error) throw new HttpError(400, "Could not create batch.");
  return toBatchDTO(data);
}

export async function getBatch(db: Db, batchId: string): Promise<BatchDTO> {
  const { data, error } = await db.from("batches").select("*").eq("id", batchId).single();
  if (error || !data) throw new HttpError(404, "Batch not found.");
  return toBatchDTO(data);
}

async function assertBatchAccess(db: Db, role: Role, userId: string, batchId: string) {
  const batch = await getBatch(db, batchId);
  if (role === "instructor" && batch.instructor_id !== userId) {
    throw new HttpError(403, "You can only access your own batches.");
  }
  return batch;
}

export async function listBatchRoster(
  db: Db,
  role: Role,
  userId: string,
  batchId: string
): Promise<{ enrollment: EnrollmentDTO; profile: ProfileDTO }[]> {
  await assertBatchAccess(db, role, userId, batchId);
  const { data: enr, error } = await db.from("enrollments").select("*").eq("batch_id", batchId);
  if (error) throw error;
  const ids = (enr ?? []).map((e) => e.student_id);
  if (!ids.length) return [];
  const { data: profiles } = await db.from("profiles").select("*").in("id", ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, toProfileDTO(p)]));
  const rows = (enr ?? [])
    .map((e) => ({ enrollment: toEnrollmentDTO(e), profile: byId.get(e.student_id) }))
    .filter((r): r is { enrollment: EnrollmentDTO; profile: ProfileDTO } => Boolean(r.profile));
  if (role === "student") return rows.filter((r) => r.enrollment.student_id === userId);
  return rows;
}

export async function assignStudentToBatch(
  db: Db,
  batchId: string,
  studentId: string
): Promise<void> {
  const batch = await getBatch(db, batchId);
  if ((batch.student_count ?? 0) >= (batch.capacity ?? 0)) {
    throw new HttpError(409, "Batch is at capacity.");
  }
  const { data: student } = await db.from("profiles").select("id, role").eq("id", studentId).single();
  if (!student || student.role !== "student") throw new HttpError(404, "Student not found.");

  const { data: existing } = await db
    .from("enrollments")
    .select("id")
    .eq("batch_id", batchId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (existing) throw new HttpError(409, "Student is already in this batch.");

  const { count } = await db.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", batch.course_id);
  const { error } = await db.from("enrollments").insert({
    student_id: studentId,
    batch_id: batchId,
    course_id: batch.course_id,
    lessons_total: count ?? 0,
  });
  if (error) throw new HttpError(500, "Could not assign student.");
  await db.from("batches").update({ student_count: (batch.student_count ?? 0) + 1 }).eq("id", batchId);
}

export async function removeStudentFromBatch(db: Db, batchId: string, studentId: string): Promise<void> {
  const batch = await getBatch(db, batchId);
  const { data: deleted, error } = await db
    .from("enrollments")
    .delete()
    .eq("batch_id", batchId)
    .eq("student_id", studentId)
    .select("id");
  if (error) throw new HttpError(500, "Could not remove student.");
  if (!deleted?.length) throw new HttpError(404, "Student is not in this batch.");
  await db.from("batches").update({ student_count: Math.max(0, (batch.student_count ?? 1) - 1) }).eq("id", batchId);
}

// All enrollments visible to the caller (RLS scopes: students see own,
// instructors see their batches', admin sees all).
export async function listEnrollments(db: Db): Promise<EnrollmentDTO[]> {
  const { data, error } = await db.from("enrollments").select("*");
  if (error) throw error;
  return (data ?? []).map(toEnrollmentDTO);
}

export interface ScheduleEventDTO {
  id: string;
  batch_id: string;
  course_title: string;
  title: string;
  day_index: number;
  date_num: number | null;
  start_hour: number;
  duration_hours: number;
  kind: "live" | "deadline" | "lab" | "review";
  join_url?: string;
  instructor_name: string;
  room_label: string;
}

export async function listScheduleEvents(db: Db): Promise<ScheduleEventDTO[]> {
  const { data, error } = await db.from("schedule_events").select("*").order("day_index").order("start_hour");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id as string,
    batch_id: r.batch_id as string,
    course_title: (r.course_title as string) ?? "",
    title: r.title as string,
    day_index: (r.day_index as number) ?? 1,
    date_num: (r.date_num as number) ?? null,
    start_hour: (r.start_hour as number) ?? 18,
    duration_hours: (r.duration_hours as number) ?? 1,
    kind: r.kind as ScheduleEventDTO["kind"],
    join_url: (r.join_url as string) ?? undefined,
    instructor_name: (r.instructor_name as string) ?? "",
    room_label: (r.room_label as string) ?? "",
  }));
}
