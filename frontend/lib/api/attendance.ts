import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { AttendanceRecord, AttendanceStatus, Enrollment } from "@/lib/types";

export const ATTENDANCE_SESSION_DATES = [
  "01 Dec 2026",
  "04 Dec 2026",
  "07 Dec 2026",
  "09 Dec 2026",
  "11 Dec 2026",
  "13 Dec 2026",
];

export type AttendanceCellStatus = AttendanceStatus;

export type BatchAttendanceRow = {
  student_id: string;
  student_name: string;
  attendance_pct: number;
  sessions: { date: string; status: AttendanceStatus }[];
};

function recomputeAttendancePct(batchId: string) {
  const records = db.attendance.filter((a) => a.batch_id === batchId);
  for (const rec of records) {
    const marked = rec.sessions.filter((s) => s.status !== "unmarked");
    const attended = marked.reduce(
      (sum, s) => sum + (s.status === "present" ? 1 : s.status === "late" ? 0.5 : 0),
      0
    );
    const pct = marked.length ? Math.round((attended / marked.length) * 100) : 0;
    const enr = db.enrollments.find(
      (e) => e.batch_id === batchId && e.student_id === rec.student_id
    );
    if (enr) enr.attendance_pct = pct;
  }
  // Batch-level average
  const batch = db.batches.find((b) => b.id === batchId);
  if (batch && records.length) {
    const avg =
      records.reduce((sum, r) => {
        const marked = r.sessions.filter((s) => s.status !== "unmarked");
        const attended = marked.reduce(
          (s2, s) => s2 + (s.status === "present" ? 1 : s.status === "late" ? 0.5 : 0),
          0
        );
        return sum + (marked.length ? (attended / marked.length) * 100 : 0);
      }, 0) / records.length;
    batch.attendance_pct = Math.round(avg);
  }
}

export async function listBatchAttendance(
  scope: Scope,
  batchId: string
): Promise<BatchAttendanceRow[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: BatchAttendanceRow[] }>(
      `/batches/${batchId}/attendance`
    );
    return res.data;
  }
  await apiDelay();
  if (scope.role === "student") return [];
  if (scope.role === "instructor") {
    const batch = db.batches.find((b) => b.id === batchId);
    if (!batch || batch.instructor_id !== scope.userId) return [];
  }
  const enrollments = db.enrollments.filter((e) => e.batch_id === batchId);
  return enrollments.map((enr: Enrollment) => {
    const profile = db.profiles.find((p) => p.id === enr.student_id);
    let rec = db.attendance.find(
      (a) => a.batch_id === batchId && a.student_id === enr.student_id
    );
    if (!rec) {
      rec = {
        batch_id: batchId,
        student_id: enr.student_id,
        sessions: ATTENDANCE_SESSION_DATES.map((date) => ({
          date,
          status: "unmarked" as const,
        })),
      };
      db.attendance.push(rec);
    }
    // Ensure all canonical dates exist
    for (const date of ATTENDANCE_SESSION_DATES) {
      if (!rec.sessions.some((s) => s.date === date)) {
        rec.sessions.push({ date, status: "unmarked" });
      }
    }
    rec.sessions.sort((a, b) => a.date.localeCompare(b.date));
    return {
      student_id: enr.student_id,
      student_name: profile?.full_name ?? "Student",
      attendance_pct: enr.attendance_pct,
      sessions: rec.sessions,
    };
  });
}

const CYCLE: AttendanceStatus[] = ["unmarked", "present", "late", "absent"];

export async function markAttendance(
  scope: Scope,
  batchId: string,
  studentId: string,
  sessionDate: string
): Promise<AttendanceStatus> {
  if (isSupabaseConfigured()) {
    // Compute the next status in the same cycle the UI uses, then PUT it.
    const rows = await listBatchAttendance(scope, batchId);
    const row = rows.find((r) => r.student_id === studentId);
    const current =
      row?.sessions.find((s) => s.date === sessionDate)?.status ?? "unmarked";
    const CYCLE: AttendanceStatus[] = ["unmarked", "present", "late", "absent"];
    const next =
      CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
    await apiFetch(`/batches/${batchId}/attendance`, {
      method: "PUT",
      body: JSON.stringify({
        student_id: studentId,
        session_date: sessionDate,
        status: next,
      }),
    });
    return next;
  }
  await apiDelay(200);
  const allowed =
    scope.role === "admin" ||
    (scope.role === "instructor" &&
      db.batches.find((b) => b.id === batchId)?.instructor_id === scope.userId);
  if (!allowed) throw new Error("Forbidden");

  let rec = db.attendance.find(
    (a) => a.batch_id === batchId && a.student_id === studentId
  );
  if (!rec) {
    rec = {
      batch_id: batchId,
      student_id: studentId,
      sessions: ATTENDANCE_SESSION_DATES.map((date) => ({
        date,
        status: "unmarked" as const,
      })),
    };
    db.attendance.push(rec);
  }
  let session = rec.sessions.find((s) => s.date === sessionDate);
  if (!session) {
    session = { date: sessionDate, status: "unmarked" };
    rec.sessions.push(session);
  }
  const next =
    CYCLE[(CYCLE.indexOf(session.status) + 1) % CYCLE.length];
  session.status = next;
  recomputeAttendancePct(batchId);
  return next;
}

export async function studentAttendancePct(
  scope: Scope,
  batchId: string
): Promise<number> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: { batch_id: string; student_id: string; attendance_pct: number }[] }>(
      "/enrollments"
    );
    return (
      res.data.find((e) => e.batch_id === batchId && e.student_id === scope.userId)
        ?.attendance_pct ?? 0
    );
  }
  const enr = db.enrollments.find(
    (e) => e.batch_id === batchId && e.student_id === scope.userId
  );
  return enr?.attendance_pct ?? 0;
}
