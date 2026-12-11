"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, UserMinus, UserPlus, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  listBatchAttendance,
  BatchAttendanceRow,
} from "@/lib/api/attendance";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusPill } from "@/components/ui/Badges";
import { newBatchSchema, NewBatchInput } from "@/lib/validation/schemas";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { Can } from "@/components/ui/Can";

const STATUS_CYCLE = ["unmarked", "present", "late", "absent"] as const;
type CellStatus = (typeof STATUS_CYCLE)[number];

const CELL_STYLE: Record<CellStatus, string> = {
  unmarked: "bg-canvas text-muted",
  present: "bg-mint-bg text-mint",
  late: "bg-butter-bg text-butter",
  absent: "bg-rose-bg text-rose",
};

const CELL_ICON: Record<CellStatus, React.ReactNode> = {
  unmarked: <span className="text-[12px] font-bold">—</span>,
  present: <Check size={16} strokeWidth={2.2} />,
  late: <span className="text-[13px] font-bold">L</span>,
  absent: <X size={16} strokeWidth={2.2} />,
};

export default function AdminBatchesPage() {
  const {
    batches,
    courses,
    profiles,
    enrollments,
    scope,
    createBatch,
    markAttendanceCell,
    assignStudentToBatch,
    removeStudentFromBatch,
    searchQuery,
  } = useAppStore();

  const [selectedBatchId, setSelectedBatchId] = useState(
    batches[0]?.id ?? "batch-web-04"
  );
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [assignStudentId, setAssignStudentId] = useState("");
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);

  const [attendanceRows, setAttendanceRows] = useState<BatchAttendanceRow[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    course_id: courses[0]?.id ?? "",
    instructor_id: "prof-ayesha",
    start_date: "05 Jan 2027",
    timing: "Mon/Wed · 7:00 PM",
    capacity: "30",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof NewBatchInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const instructors = profiles.filter((p) => p.role === "instructor");

  const visibleBatches = batches.filter((b) =>
    searchQuery
      ? b.name.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const activeBatch =
    batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  // Roster for the selected batch
  const roster = enrollments
    .filter((e) => e.batch_id === activeBatch?.id)
    .map((e) => ({
      enrollment: e,
      profile: profiles.find((p) => p.id === e.student_id),
    }))
    .filter((r) => r.profile);

  const unassignedStudents = profiles.filter(
    (p) =>
      p.role === "student" &&
      !enrollments.some(
        (e) => e.batch_id === activeBatch?.id && e.student_id === p.id
      )
  );

  useEffect(() => {
    if (!activeBatch?.id) return;
    let cancelled = false;
    setAttendanceLoading(true);
    listBatchAttendance(scope, activeBatch.id)
      .then((rows) => {
        if (!cancelled) setAttendanceRows(rows);
      })
      .catch(() => {
        if (!cancelled) setAttendanceRows([]);
      })
      .finally(() => {
        if (!cancelled) setAttendanceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeBatch?.id, scope, batches, enrollments]);

  // After store refresh, reload attendance for the visible batch.
  useEffect(() => {
    if (!activeBatch?.id) return;
    listBatchAttendance(scope, activeBatch.id)
      .then(setAttendanceRows)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollments, profiles]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = newBatchSchema.safeParse(form);
    if (!parsed.success) {
      const errs: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof NewBatchInput;
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    createBatch(parsed.data);
    setTimeout(() => {
      setSubmitting(false);
      setNewModalOpen(false);
      setForm({
        name: "",
        course_id: courses[0]?.id ?? "",
        instructor_id: "prof-ayesha",
        start_date: "05 Jan 2027",
        timing: "Mon/Wed · 7:00 PM",
        capacity: "30",
      });
    }, 500);
  };

  const handleAssign = () => {
    if (!assignStudentId || !activeBatch) return;
    assignStudentToBatch(activeBatch.id, assignStudentId);
    setAssignStudentId("");
  };

  const sessionDates =
    attendanceRows[0]?.sessions.map((s) => s.date) ?? [];

  const cellStatus = (row: BatchAttendanceRow, date: string): CellStatus => {
    const s = row.sessions.find((x) => x.date === date);
    return (s?.status as CellStatus) ?? "unmarked";
  };

  const nextStatus = (s: CellStatus): CellStatus =>
    STATUS_CYCLE[(STATUS_CYCLE.indexOf(s) + 1) % STATUS_CYCLE.length];

  return (
    <AppShell
      role="admin"
      title="Batches"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Active batches"
        countText={`${visibleBatches.length} cohorts`}
        rightSlot={
          <Can permission="batch:create">
            <Button
              variant="volt"
              size="sm"
              onClick={() => setNewModalOpen(true)}
            >
              <Plus size={16} strokeWidth={2} />
              New batch
            </Button>
          </Can>
        }
      >
        <div className="space-y-2.5">
          {visibleBatches.length === 0 && (
            <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
              No batches match your search.
            </p>
          )}
          {visibleBatches.map((batch) => {
            const course = courses.find((c) => c.id === batch.course_id);
            const ins = profiles.find((p) => p.id === batch.instructor_id);
            const selected = batch.id === activeBatch?.id;
            return (
              <button
                key={batch.id}
                type="button"
                onClick={() => setSelectedBatchId(batch.id)}
                className={`w-full text-left rounded-row p-4 transition-colors grid grid-cols-1 md:grid-cols-5 gap-3 items-center ${
                  selected
                    ? "bg-electric-50 border border-electric"
                    : "bg-canvas hover:bg-electric-50/60"
                }`}
              >
                <div className="md:col-span-2">
                  <p className="font-semibold text-[15px] text-ink">
                    {batch.name}
                  </p>
                  <p className="text-[13px] text-muted">{course?.title}</p>
                </div>
                <div className="text-[14px] text-text">{ins?.full_name}</div>
                <div className="text-[14px] text-muted">
                  {batch.start_date} · {batch.student_count}/{batch.capacity}{" "}
                  students
                </div>
                <div className="md:text-right font-display text-[15px] font-semibold text-electric">
                  {batch.attendance_pct}% attend.
                </div>
              </button>
            );
          })}
        </div>
      </Widget>

      {activeBatch && (
        <>
          {/* Roster management */}
          <Widget
            title={`${activeBatch.name} — Students`}
            countText={`${roster.length}/${activeBatch.capacity} enrolled`}
          >
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex-1 max-w-sm">
                <Select
                  label="Add student to batch"
                  hideLabel
                  value={assignStudentId}
                  onChange={(e) => setAssignStudentId(e.target.value)}
                  options={[
                    { value: "", label: "Choose a student…" },
                    ...unassignedStudents.map((s) => ({
                      value: s.id,
                      label: s.full_name,
                    })),
                  ]}
                />
              </div>
              <Can permission="batch:manage">
                <Button
                  variant="electric"
                  size="sm"
                  onClick={handleAssign}
                  disabled={!assignStudentId}
                >
                  <UserPlus size={16} strokeWidth={1.75} />
                  Assign student
                </Button>
              </Can>
            </div>

            {roster.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                No students enrolled yet. Assign a student above.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {roster.map(({ enrollment, profile }) => (
                  <div
                    key={enrollment.id}
                    className="flex items-center justify-between gap-2 rounded-row bg-canvas px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[14px] text-ink truncate">
                        {profile?.full_name}
                      </p>
                      <p className="text-[12px] text-muted">
                        {enrollment.progress_pct}% progress ·{" "}
                        {enrollment.attendance_pct}% attendance
                      </p>
                    </div>
                    <Can permission="batch:manage">
                      <button
                        type="button"
                        aria-label={`Remove ${profile?.full_name} from batch`}
                        onClick={() =>
                          setRemoveTarget(profile?.id ?? null)
                        }
                        className="w-8 h-8 rounded-pill text-rose hover:bg-rose-bg inline-flex items-center justify-center shrink-0"
                      >
                        <UserMinus size={15} strokeWidth={1.75} />
                      </button>
                    </Can>
                  </div>
                ))}
              </div>
            )}
          </Widget>

          {/* Attendance grid */}
          <Widget
            title={`${activeBatch.name} — Attendance`}
            countText="Tap a cell to cycle: unmarked → present → late → absent"
          >
            {attendanceLoading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-11 rounded-row bg-canvas animate-pulse"
                  />
                ))}
              </div>
            ) : attendanceRows.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                No students enrolled in this batch yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-2 text-center">Attend %</th>
                      {sessionDates.map((d) => (
                        <th key={d} className="py-2.5 px-2 text-center whitespace-nowrap">
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {attendanceRows.map((row) => (
                      <tr key={row.student_id}>
                        <td className="py-3 px-3 font-semibold text-[15px] text-ink">
                          {row.student_name}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <StatusPill
                            tone={
                              row.attendance_pct >= 75
                                ? "mint"
                                : row.attendance_pct >= 50
                                ? "butter"
                                : "rose"
                            }
                          >
                            {row.attendance_pct}%
                          </StatusPill>
                        </td>
                        {sessionDates.map((date) => {
                          const status = cellStatus(row, date);
                          return (
                            <td key={date} className="py-3 px-2 text-center">
                              <button
                                type="button"
                                aria-label={`${row.student_name} — ${date}: ${status}. Activate for ${nextStatus(status)}`}
                                onClick={() =>
                                  markAttendanceCell(
                                    activeBatch.id,
                                    row.student_id,
                                    date
                                  )
                                }
                                className={`w-9 h-9 rounded-row inline-flex items-center justify-center transition-colors ${CELL_STYLE[status]}`}
                              >
                                {CELL_ICON[status]}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Widget>
        </>
      )}

      {/* Remove student confirm */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget && activeBatch) {
            removeStudentFromBatch(activeBatch.id, removeTarget);
            setRemoveTarget(null);
          }
        }}
        title="Remove student from batch"
        itemName={
          profiles.find((p) => p.id === removeTarget)?.full_name ?? "this student"
        }
        confirmLabel="Remove"
      />

      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Create new batch"
        subtitle="Schedule an upcoming cohort"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Batch name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Frontend — Batch 06"
            error={errors.name}
          />
          <Select
            label="Course"
            value={form.course_id}
            onChange={(e) => setForm({ ...form, course_id: e.target.value })}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
            error={errors.course_id}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Instructor"
              value={form.instructor_id}
              onChange={(e) =>
                setForm({ ...form, instructor_id: e.target.value })
              }
              options={instructors.map((i) => ({
                value: i.id,
                label: i.full_name,
              }))}
              error={errors.instructor_id}
            />
            <Input
              label="Capacity"
              type="number"
              min={1}
              max={200}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              error={errors.capacity}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              placeholder="05 Jan 2027"
              error={errors.start_date}
            />
            <Input
              label="Weekly schedule"
              value={form.timing}
              onChange={(e) => setForm({ ...form, timing: e.target.value })}
              placeholder="Mon/Wed · 7:00 PM"
              error={errors.timing}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setNewModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={submitting}>
              {submitting ? "Creating…" : "Create batch"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
