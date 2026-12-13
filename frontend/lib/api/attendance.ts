import { apiFetch } from "./client";
import { Scope } from "./scope";
import { AttendanceStatus } from "@/lib/types";

export type AttendanceCellStatus = AttendanceStatus;

export type BatchAttendanceRow = {
  student_id: string;
  student_name: string;
  attendance_pct: number;
  sessions: { date: string; status: AttendanceStatus }[];
};

export async function listBatchAttendance(
  scope: Scope,
  batchId: string
): Promise<BatchAttendanceRow[]> {
  const res = await apiFetch<{ data: BatchAttendanceRow[] }>(
    `/batches/${batchId}/attendance`
  );
  return res.data;
}

const CYCLE: AttendanceStatus[] = ["unmarked", "present", "late", "absent"];

export async function markAttendance(
  scope: Scope,
  batchId: string,
  studentId: string,
  sessionDate: string
): Promise<AttendanceStatus> {
  // Compute the next status in the same cycle the UI uses, then PUT it.
  const rows = await listBatchAttendance(scope, batchId);
  const row = rows.find((r) => r.student_id === studentId);
  const current =
    row?.sessions.find((s) => s.date === sessionDate)?.status ?? "unmarked";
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

export async function studentAttendancePct(
  scope: Scope,
  batchId: string
): Promise<number> {
  const res = await apiFetch<{ data: { batch_id: string; student_id: string; attendance_pct: number }[] }>(
    "/enrollments"
  );
  return (
    res.data.find((e) => e.batch_id === batchId && e.student_id === scope.userId)
      ?.attendance_pct ?? 0
  );
}
