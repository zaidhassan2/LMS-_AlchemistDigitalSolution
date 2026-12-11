# Forgeline Academy — Audit & Completion: Complete Code Appendix


## `app/admin/announcements/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { Calendar, Megaphone } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { announcementSchema } from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Input, Select } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Badges";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

export default function AdminAnnouncementsPage() {
  const { batches, announcements, createAnnouncement } = useAppStore();
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [errors, setErrors] = useState<{ title?: string; body?: string; batch_id?: string; live_link?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const filtered = announcements.filter(
    (a) => selectedBatchId === "all" || a.batch_id === selectedBatchId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = announcementSchema.safeParse({
      batch_id: selectedBatchId,
      title,
      body,
      live_link: liveLink || undefined,
    });
    if (!parsed.success) {
      const errs: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    createAnnouncement(parsed.data);
    setTimeout(() => {
      setSubmitting(false);
      setTitle("");
      setBody("");
      setLiveLink("");
    }, 500);
  };

  return (
    <AppShell
      role="admin"
      title="Announcements"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Widget title="Post announcement" className="xl:col-span-4">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Select
              label="Post to batch"
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              options={batches.map((b) => ({ value: b.id, label: b.name }))}
              error={errors.batch_id}
            />
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Live class moved to Friday"
              error={errors.title}
            />
            <div>
              <label
                htmlFor="admin-ann-body"
                className="block text-[13px] font-semibold text-text mb-1.5"
              >
                Message
              </label>
              <textarea
                id="admin-ann-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                placeholder="Write the announcement students will see..."
                aria-invalid={Boolean(errors.body)}
                aria-describedby={errors.body ? "admin-ann-body-error" : undefined}
                className="w-full rounded-row border border-line bg-surface px-3.5 py-2.5 text-[16px] text-ink placeholder:text-muted focus:outline-none focus:border-electric focus:ring-2 focus:ring-electric/20"
              />
              {errors.body && (
                <p id="admin-ann-body-error" className="mt-1 text-[13px] text-rose font-medium">
                  {errors.body}
                </p>
              )}
            </div>
            <Input
              label="Live class link (optional)"
              type="url"
              value={liveLink}
              onChange={(e) => setLiveLink(e.target.value)}
              placeholder="https://meet.example.com/..."
              error={errors.live_link}
            />
            <Button type="submit" variant="electric" fullWidth disabled={submitting}>
              {submitting ? "Posting…" : (
                <>
                  <Megaphone size={16} strokeWidth={1.75} />
                  Post announcement
                </>
              )}
            </Button>
          </form>
        </Widget>

        <Widget
          title="Announcement feed"
          countText={`${filtered.length} posts`}
          className="xl:col-span-8"
        >
          <div className="flex flex-wrap gap-2 mb-4">
            <Chip
              active={selectedBatchId === "all"}
              onClick={() => setSelectedBatchId("all")}
            >
              All batches
            </Chip>
            {batches.slice(0, 6).map((b) => (
              <Chip
                key={b.id}
                active={selectedBatchId === b.id}
                onClick={() => setSelectedBatchId(b.id)}
              >
                {b.name}
              </Chip>
            ))}
          </div>
          <div className="space-y-3">
            {filtered.length === 0 && (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                No announcements for this selection yet.
              </p>
            )}
            {filtered.map((a) => {
              const batch = batches.find((b) => b.id === a.batch_id);
              return (
                <article
                  key={a.id}
                  className="rounded-row bg-canvas p-4 space-y-2"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <Chip active>{a.tag}</Chip>
                    <span className="inline-flex items-center gap-1 text-[13px] text-muted">
                      <Calendar size={13} strokeWidth={1.75} />
                      {a.created_at}
                    </span>
                  </div>
                  <h3 className="font-heading text-[16px] font-semibold text-ink">
                    {a.title}
                  </h3>
                  <p className="text-[15px] text-text whitespace-pre-line">
                    {a.body}
                  </p>
                  <p className="text-[13px] text-muted">
                    {batch?.name} · {a.read_count}/{a.total_recipients} read
                  </p>
                  {a.live_link && /^https:\/\//.test(a.live_link) && (
                    <a
                      href={a.live_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex text-[14px] font-semibold text-electric hover:underline"
                    >
                      Join live class link →
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </Widget>
      </div>
    </AppShell>
  );
}

```


## `app/admin/batches/page.tsx`

```tsx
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

```


## `app/admin/fees/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Payment } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { recordPaymentSchema } from "@/lib/validation/schemas";
import { Can } from "@/components/ui/Can";
import { formatPKR } from "@/lib/utils";

export default function AdminFeesPage() {
  const {
    payments,
    profiles,
    pendingDuesTotal,
    recordPayment,
    searchQuery,
  } = useAppStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState(
    payments.find((p) => p.due_pkr > 0)?.id ?? payments[0]?.id ?? ""
  );
  const [amount, setAmount] = useState("15000");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const visiblePayments = payments.filter((p) => {
    if (!searchQuery) return true;
    const stu = profiles.find((pr) => pr.id === p.student_id);
    return (
      stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.receipt_no.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalPaidShown = visiblePayments.reduce((s, p) => s + p.paid_pkr, 0);

  const openModalFor = (paymentId?: string) => {
    if (paymentId) setSelectedPaymentId(paymentId);
    setError("");
    setModalOpen(true);
  };

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = recordPaymentSchema.safeParse({
      payment_id: selectedPaymentId,
      amount_pkr: amount,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid amount.");
      return;
    }
    setError("");
    setSubmitting(true);
    recordPayment(parsed.data.payment_id, parsed.data.amount_pkr);
    setTimeout(() => {
      setSubmitting(false);
      setModalOpen(false);
    }, 500);
  };

  const columns: Column<Payment>[] = [
    {
      key: "student",
      header: "Student",
      render: (p) => {
        const stu = profiles.find((pr) => pr.id === p.student_id);
        return (
          <div>
            <p className="font-semibold text-ink">{stu?.full_name}</p>
            <p className="text-[12px] text-muted">{p.receipt_no}</p>
          </div>
        );
      },
    },
    {
      key: "plan",
      header: "Plan",
      render: (p) => p.instalment_label,
    },
    {
      key: "paid",
      header: "Paid",
      render: (p) => (
        <span className="font-semibold text-mint">
          {formatPKR(p.paid_pkr)}
        </span>
      ),
    },
    {
      key: "due",
      header: "Due",
      render: (p) => (
        <span className="font-semibold text-ink">{formatPKR(p.due_pkr)}</span>
      ),
    },
    {
      key: "next_due",
      header: "Next due date",
      render: (p) => <span className="text-muted">{p.due_date}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (p) => (
        <div className="flex items-center justify-end gap-2">
          <StatusPill
            tone={
              p.status === "Paid"
                ? "mint"
                : p.status === "Installment plan"
                ? "butter"
                : "rose"
            }
          >
            {p.status}
          </StatusPill>
          {p.due_pkr > 0 && (
            <Can permission="fee:record">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openModalFor(p.id)}
              >
                Pay
              </Button>
            </Can>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      role="admin"
      title="Fees & Instalments"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Instalment ledger"
        countText={`${visiblePayments.length} accounts`}
        rightSlot={
          <Can permission="fee:record">
            <Button variant="volt" size="sm" onClick={() => openModalFor()}>
              <Plus size={16} strokeWidth={2} />
              Record payment
            </Button>
          </Can>
        }
      >
        <DataTable
          columns={columns}
          rows={visiblePayments}
          rowKey={(p) => p.id}
        />

        {/* Totals Row */}
        <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4 rounded-row bg-canvas px-4 py-3.5">
          <div className="text-[14px] text-muted">
            Ledger collected:{" "}
            <strong className="text-mint">{formatPKR(totalPaidShown)}</strong>
          </div>
          <div className="text-[15px] font-semibold text-ink">
            Pending dues total:{" "}
            <span className="font-display text-electric">
              {formatPKR(pendingDuesTotal)}
            </span>
          </div>
        </div>
      </Widget>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record fee payment"
        subtitle="Updates student instalment status and total dues"
      >
        <form onSubmit={handleRecord} className="space-y-4">
          <Select
            label="Student account"
            value={selectedPaymentId}
            onChange={(e) => setSelectedPaymentId(e.target.value)}
            options={payments.map((p) => {
              const stu = profiles.find((pr) => pr.id === p.student_id);
              return {
                value: p.id,
                label: `${stu?.full_name} — Due ${formatPKR(p.due_pkr)}`,
              };
            })}
          />
          <Input
            label="Amount received (PKR)"
            type="number"
            min={500}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={error}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="electric"
              disabled={submitting}
            >
              {submitting ? "Recording…" : "Confirm payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

```


## `app/admin/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import * as analyticsApi from "@/lib/api/analytics";
import { StatRow, StatWidget, Widget } from "@/components/data/Widget";
import { Donut } from "@/components/data/Charts";
import { ProgressBar } from "@/components/data/Progress";
import { StatusPill } from "@/components/ui/Badges";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { formatPKR } from "@/lib/utils";

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    courses,
    batches,
    enrollments,
    profiles,
    payments,
    pendingDuesTotal,
    searchQuery,
  } = useAppStore();

  const [academyStats, setAcademyStats] = useState({
    activeStudents: 0,
    avgBatchCompletion: 0,
    activeBatchesCount: 0,
  });
  useEffect(() => {
    analyticsApi.getAcademyStats().then(setAcademyStats).catch(() => {});
  }, []);

  const publishedCount = courses.filter((c) => c.status === "Published").length;

  const recentEnrolments = enrollments.filter((enr) => {
    if (!searchQuery) return true;
    const stu = profiles.find((p) => p.id === enr.student_id);
    const batch = batches.find((b) => b.id === enr.batch_id);
    return (
      stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch?.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const bestCompletion = Math.max(...batches.map((b) => b.completion_pct));

  const feeSlices = (() => {
    const counts = { Paid: 0, Installment: 0, Pending: 0 };
    payments.forEach((p) => {
      if (p.status === "Paid") counts.Paid += 1;
      else if (p.status === "Installment plan") counts.Installment += 1;
      else counts.Pending += 1;
    });
    const total = Math.max(1, counts.Paid + counts.Installment + counts.Pending);
    return [
      { name: "Paid", value: Math.round((counts.Paid / total) * 100), color: "#1F9D55" },
      { name: "Installment", value: Math.round((counts.Installment / total) * 100), color: "#C99A00" },
      { name: "Pending", value: Math.round((counts.Pending / total) * 100), color: "#E0435E" },
    ];
  })();

  return (
    <AppShell
      role="admin"
      title="Academy Overview"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <StatRow>
        <StatWidget
          label="Active students"
          value={academyStats.activeStudents}
          meta={`${academyStats.activeBatchesCount} active batches`}
        />
        <StatWidget
          label="Published courses"
          value={publishedCount}
          meta="View builder →"
          onClick={() => router.push("/admin/courses")}
        />
        <StatWidget
          label="Avg batch completion"
          value={`${academyStats.avgBatchCompletion}%`}
          meta="+6% this quarter"
        />
        <StatWidget
          label="Pending dues"
          value={formatPKR(pendingDuesTotal)}
          meta="Review fees →"
          highlight
          onClick={() => router.push("/admin/fees")}
        />
      </StatRow>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Batch completion horizontal bars */}
        <Widget
          title="Batch completion"
          countText={`${batches.length} cohorts`}
          actionLabel="Manage batches"
          actionHref="/admin/batches"
          className="lg:col-span-7"
        >
          <div className="space-y-4">
            {batches.map((batch) => {
              const isBest = batch.completion_pct === bestCompletion;
              return (
                <div key={batch.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-semibold text-ink">
                      {batch.name}
                    </span>
                    <span className="font-display text-[14px] font-semibold text-ink">
                      {batch.completion_pct}%
                    </span>
                  </div>
                  <ProgressBar
                    value={batch.completion_pct}
                    tone={isBest ? "volt" : "electric"}
                    height="h-3"
                  />
                </div>
              );
            })}
          </div>
        </Widget>

        {/* Fee status donut */}
        <div className="lg:col-span-5">
          <Donut
            title="Fee status"
            centerValue={`${feeSlices[0].value}%`}
            centerLabel="Paid"
            slices={feeSlices}
          />
        </div>
      </div>

      {/* Recent enrolments */}
      <Widget
        title="Recent enrolments"
        countText={`${recentEnrolments.length} records`}
        actionLabel="All students"
        actionHref="/admin/students"
      >
        <div className="space-y-2.5">
          {recentEnrolments.slice(0, 5).map((enr) => {
            const stu = profiles.find((p) => p.id === enr.student_id);
            const batch = batches.find((b) => b.id === enr.batch_id);
            const pay = payments.find((p) => p.student_id === enr.student_id);
            return (
              <div
                key={enr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-pill text-white text-[12px] font-bold inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: stu?.avatar_color ?? "#2F5BFF" }}
                  >
                    {stu?.avatar_initials}
                  </span>
                  <div>
                    <p className="font-semibold text-[15px] text-ink">
                      {stu?.full_name}
                    </p>
                    <p className="text-[13px] text-muted">
                      {batch?.name} · Enrolled {enr.enrolled_at}
                    </p>
                  </div>
                </div>
                <StatusPill
                  tone={
                    pay?.status === "Paid"
                      ? "mint"
                      : pay?.status === "Installment plan"
                      ? "butter"
                      : "rose"
                  }
                >
                  {pay?.status ?? "Paid"}
                </StatusPill>
              </div>
            );
          })}
        </div>
      </Widget>
    </AppShell>
  );
}

```


## `app/admin/students/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileText, MessageSquare, Plus, UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { formatPKR, maskPhone } from "@/lib/utils";
import { PaymentStatus, Profile } from "@/lib/types";
import {
  registerStudentSchema,
  RegisterStudentInput,
} from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Drawer, Modal } from "@/components/ui/Overlays";
import { ProgressRing } from "@/components/data/Progress";
import { ReceiptView } from "@/components/domain/CertificateAndReceipt";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { Can } from "@/components/ui/Can";

type StudentTableRow = {
  profile: Profile;
  batchId: string;
  batchName: string;
  courseName: string;
  attendancePct: number;
  feeStatus: PaymentStatus;
  paidPkr: number;
  duePkr: number;
  receiptNo: string;
};

const FEE_PLAN_OPTIONS = [
  { value: "full", label: "Full Paid" },
  { value: "installment", label: "Installment Plan" },
  { value: "pending", label: "Pending Dues" },
];

export default function AdminStudentsPage() {
  const {
    profiles,
    enrollments,
    batches,
    courses,
    payments,
    searchQuery,
    registerStudent,
  } = useAppStore();

  const [localSearch, setLocalSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [feeFilter, setFeeFilter] = useState<"all" | PaymentStatus>("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Register form state
  const [reg, setReg] = useState({
    full_name: "",
    email: "",
    phone: "",
    course_id: courses[0]?.id ?? "",
    batch_id: batches[0]?.id ?? "",
    fee_plan: "installment" as RegisterStudentInput["fee_plan"],
    instalments_count: "3",
    first_payment_pkr: "20000",
  });
  const [regErrors, setRegErrors] = useState<
    Partial<Record<keyof RegisterStudentInput, string>>
  >({});

  const studentProfiles = profiles.filter((p) => p.role === "student");

  const rows: StudentTableRow[] = studentProfiles
    .map((profile) => {
      const enr = enrollments.find((e) => e.student_id === profile.id);
      const batch = batches.find((b) => b.id === enr?.batch_id) ?? batches[0];
      const course = courses.find((c) => c.id === enr?.course_id);
      const pay = payments.find((p) => p.student_id === profile.id);
      return {
        profile,
        batchId: batch?.id ?? "",
        batchName: batch?.name ?? "—",
        courseName: course?.title ?? "—",
        attendancePct: enr?.attendance_pct ?? 0,
        feeStatus: pay?.status ?? "Pending dues",
        paidPkr: pay?.paid_pkr ?? 0,
        duePkr: pay?.due_pkr ?? 0,
        receiptNo: pay?.receipt_no ?? "—",
      };
    })
    .filter((row) => {
      const q = (localSearch || searchQuery).toLowerCase();
      if (q) {
        const hit =
          row.profile.full_name.toLowerCase().includes(q) ||
          row.profile.email.toLowerCase().includes(q) ||
          row.batchName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (batchFilter !== "all" && row.batchId !== batchFilter) return false;
      if (feeFilter !== "all" && row.feeStatus !== feeFilter) return false;
      return true;
    });

  const selectedRow =
    rows.find((r) => r.profile.id === selectedStudentId) ?? null;
  const selectedPayments = selectedRow
    ? payments.filter((p) => p.student_id === selectedRow.profile.id)
    : [];
  const selectedPayment = selectedPayments[0] ?? null;
  const selectedBatch = selectedRow
    ? batches.find((b) => b.id === selectedRow.batchId)
    : undefined;

  const batchesForCourse = batches.filter(
    (b) => b.course_id === reg.course_id
  );

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = registerStudentSchema.safeParse({
      ...reg,
      instalments_count: reg.instalments_count,
      first_payment_pkr: reg.first_payment_pkr,
    });
    if (!parsed.success) {
      const errs: typeof regErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof RegisterStudentInput;
        if (!errs[key]) errs[key] = issue.message;
      }
      setRegErrors(errs);
      return;
    }
    setRegErrors({});
    setSubmitting(true);
    registerStudent(parsed.data);
    // Service runs async inside the store; close after a beat and reset.
    setTimeout(() => {
      setSubmitting(false);
      setRegisterOpen(false);
      setReg({
        full_name: "",
        email: "",
        phone: "",
        course_id: courses[0]?.id ?? "",
        batch_id: batches[0]?.id ?? "",
        fee_plan: "installment",
        instalments_count: "3",
        first_payment_pkr: "20000",
      });
    }, 500);
  };

  const columns: Column<StudentTableRow>[] = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded-pill text-white text-[12px] font-bold inline-flex items-center justify-center shrink-0"
            style={{ backgroundColor: r.profile.avatar_color }}
          >
            {r.profile.avatar_initials}
          </span>
          <div>
            <p className="font-semibold text-ink">{r.profile.full_name}</p>
            <p className="text-[13px] text-muted">{maskPhone(r.profile.phone)}</p>
          </div>
        </div>
      ),
    },
    {
      key: "batch",
      header: "Batch",
      render: (r) => (
        <div>
          <span className="font-medium text-ink">{r.batchName}</span>
          <p className="text-[12px] text-muted">{r.courseName}</p>
        </div>
      ),
    },
    {
      key: "attendance",
      header: "Attendance",
      render: (r) => <span className="font-semibold">{r.attendancePct}%</span>,
    },
    {
      key: "fee",
      header: "Fee status",
      render: (r) => (
        <StatusPill
          tone={
            r.feeStatus === "Paid"
              ? "mint"
              : r.feeStatus === "Installment plan"
              ? "butter"
              : "rose"
          }
        >
          {r.feeStatus}
        </StatusPill>
      ),
    },
    {
      key: "due",
      header: "Balance due",
      align: "right",
      render: (r) => (
        <span className="font-semibold text-ink">
          {formatPKR(r.duePkr)}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      role="admin"
      title="Students"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Student directory"
        countText={`${rows.length} shown`}
        rightSlot={
          <Can permission="student:register">
            <Button
              variant="volt"
              size="sm"
              onClick={() => setRegisterOpen(true)}
            >
              <UserPlus size={16} strokeWidth={2} />
              Register student
            </Button>
          </Can>
        }
      >
        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
            <Input
              label="Search students"
              hideLabel
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search name, email, or batch..."
            />
            <Select
              label="Filter by batch"
              hideLabel
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              options={[
                { value: "all", label: "All batches" },
                ...batches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              ["all", "Paid", "Installment plan", "Pending dues"] as const
            ).map((status) => (
              <Chip
                key={status}
                active={feeFilter === status}
                onClick={() => setFeeFilter(status)}
              >
                {status === "all" ? "All fees" : status}
              </Chip>
            ))}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.profile.id}
          onRowClick={(r) => setSelectedStudentId(r.profile.id)}
          emptyText="No students match these filters. Register a new student to get started."
        />
      </Widget>

      {/* Student Detail Drawer */}
      <Drawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedStudentId(null)}
        title={selectedRow?.profile.full_name ?? "Student profile"}
        subtitle={selectedRow?.batchName}
      >
        {selectedRow && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 rounded-widget bg-canvas p-4">
              <div className="space-y-1">
                <p className="text-[14px] text-muted">
                  {selectedRow.profile.email}
                </p>
                <p className="text-[14px] text-muted">
                  {selectedRow.profile.phone} · {selectedRow.profile.city}
                </p>
                <StatusPill
                  tone={
                    selectedRow.feeStatus === "Paid"
                      ? "mint"
                      : selectedRow.feeStatus === "Installment plan"
                      ? "butter"
                      : "rose"
                  }
                >
                  {selectedRow.feeStatus}
                </StatusPill>
              </div>
              <ProgressRing
                value={selectedRow.attendancePct}
                size={84}
                label="Attendance"
              />
            </div>

            {/* Instalment Schedule */}
            <div>
              <h3 className="font-heading text-[16px] font-semibold text-ink mb-2.5">
                Instalment schedule
              </h3>
              {selectedPayments.length === 0 ? (
                <p className="rounded-row bg-canvas px-4 py-4 text-[14px] text-muted">
                  No fee plan on record for this student yet.
                </p>
              ) : (
                <div className="rounded-row border border-line divide-y divide-line">
                  {selectedPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="px-4 py-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[14px]">
                        <span className="font-medium text-ink">
                          {pay.instalment_label} · {pay.receipt_no}
                        </span>
                        <StatusPill
                          tone={
                            pay.status === "Paid"
                              ? "mint"
                              : pay.status === "Installment plan"
                              ? "butter"
                              : "rose"
                          }
                        >
                          {pay.status}
                        </StatusPill>
                      </div>
                      <div className="flex items-center justify-between text-[13px] text-muted">
                        <span>
                          Paid {formatPKR(pay.paid_pkr)} of{" "}
                          {formatPKR(pay.amount_pkr)}
                        </span>
                        <span>
                          Balance {formatPKR(pay.due_pkr)} · Next due{" "}
                          {pay.due_date}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Can permission="receipt:download">
                <Button
                  variant="electric"
                  fullWidth
                  onClick={() => setReceiptOpen(true)}
                  disabled={!selectedPayment}
                >
                  <FileText size={16} strokeWidth={1.75} />
                  Download receipt
                </Button>
              </Can>
              <Link href="/admin/messages" className="w-full">
                <Button variant="outline" fullWidth>
                  <MessageSquare size={16} strokeWidth={1.75} />
                  Message student
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Drawer>

      {/* Printable Receipt Modal */}
      <Modal
        open={receiptOpen && Boolean(selectedPayment) && Boolean(selectedRow)}
        onClose={() => setReceiptOpen(false)}
        title="Fee receipt"
        subtitle={selectedPayment?.receipt_no}
      >
        {selectedPayment && selectedRow && (
          <ReceiptView
            payment={selectedPayment}
            student={selectedRow.profile}
            batch={selectedBatch}
          />
        )}
      </Modal>

      {/* Register Student Modal */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register student"
        subtitle="Creates the profile, enrols them in a batch and sets up the fee plan"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full name"
              value={reg.full_name}
              onChange={(e) => setReg({ ...reg, full_name: e.target.value })}
              placeholder="e.g. Hamza Rauf"
              error={regErrors.full_name}
            />
            <Input
              label="Phone"
              type="tel"
              value={reg.phone}
              onChange={(e) => setReg({ ...reg, phone: e.target.value })}
              placeholder="0300 4189201"
              error={regErrors.phone}
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={reg.email}
            onChange={(e) => setReg({ ...reg, email: e.target.value })}
            placeholder="name@forgeline.edu.pk"
            error={regErrors.email}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Course"
              value={reg.course_id}
              onChange={(e) => {
                const courseId = e.target.value;
                const firstBatch = batches.find((b) => b.course_id === courseId);
                setReg({
                  ...reg,
                  course_id: courseId,
                  batch_id: firstBatch?.id ?? "",
                });
              }}
              options={courses.map((c) => ({
                value: c.id,
                label: `${c.title} (${formatPKR(c.fee_pkr)})`,
              }))}
              error={regErrors.course_id}
            />
            <Select
              label="Batch"
              value={reg.batch_id}
              onChange={(e) => setReg({ ...reg, batch_id: e.target.value })}
              options={batchesForCourse.map((b) => ({
                value: b.id,
                label: `${b.name} · ${b.student_count}/${b.capacity} seats`,
              }))}
              error={regErrors.batch_id}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Fee plan"
              value={reg.fee_plan}
              onChange={(e) =>
                setReg({
                  ...reg,
                  fee_plan: e.target.value as RegisterStudentInput["fee_plan"],
                })
              }
              options={FEE_PLAN_OPTIONS}
            />
            {reg.fee_plan !== "full" && (
              <Input
                label="No. of instalments"
                type="number"
                min={1}
                max={12}
                value={reg.instalments_count}
                onChange={(e) =>
                  setReg({ ...reg, instalments_count: e.target.value })
                }
                error={regErrors.instalments_count}
              />
            )}
            <Input
              label="First payment (PKR)"
              type="number"
              min={0}
              value={reg.first_payment_pkr}
              onChange={(e) =>
                setReg({ ...reg, first_payment_pkr: e.target.value })
              }
              error={regErrors.first_payment_pkr}
            />
          </div>
          <p className="text-[13px] text-muted">
            A receipt is generated automatically and the student appears in the
            batch attendance grid.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setRegisterOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={submitting}>
              {submitting ? "Registering…" : (
                <>
                  <Plus size={16} strokeWidth={2} />
                  Register &amp; enrol
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

```


## `app/api/mock-login/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { PROFILES } from "@/lib/mock-data";
import { Role } from "@/lib/types";
import {
  encodeSessionCookie,
  SESSION_COOKIE,
  SESSION_TTL_MS,
} from "@/lib/auth/session";

const DEMO_PASSWORDS: Record<Role, string> = {
  student: "batch04-student",
  instructor: "mentor-forgeline",
  admin: "admin-lahore",
};

// Mock login. Mirrors the future Supabase auth call: validates credentials and
// sets an httpOnly session cookie. Returns the public profile shape.
export async function POST(req: NextRequest) {
  let body: { role?: Role; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { role, email, password } = body;
  if (!role || !["student", "instructor", "admin"].includes(role)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const profile = PROFILES.find(
    (p) => p.role === role && p.email.toLowerCase() === (email ?? "").toLowerCase()
  );

  // Generic error — never reveal which field failed.
  if (!profile || password !== DEMO_PASSWORDS[role]) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 }
    );
  }

  const cookieValue = encodeSessionCookie({
    userId: profile.id,
    role: profile.role,
    name: profile.full_name,
    email: profile.email,
  });

  const res = NextResponse.json({
    user: {
      userId: profile.id,
      role: profile.role,
      name: profile.full_name,
      email: profile.email,
    },
  });
  res.cookies.set(SESSION_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}

```


## `app/api/mock-logout/route.ts`

```ts
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

```


## `app/api/session/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { PROFILES } from "@/lib/mock-data";
import {
  decodeSessionCookie,
  SESSION_COOKIE,
} from "@/lib/auth/session";

// Returns the current mock session profile (or 401). The client store uses
// this to bootstrap scoped data; later this becomes the Supabase session/user
// endpoint.
export async function GET(req: NextRequest) {
  const session = decodeSessionCookie(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  const profile = PROFILES.find((p) => p.id === session.userId);
  if (!profile) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      userId: session.userId,
      role: session.role,
      name: session.name,
      email: session.email,
    },
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      avatar_initials: profile.avatar_initials,
      avatar_color: profile.avatar_color,
      city: profile.city,
      joined_at: profile.joined_at,
    },
  });
}

```


## `app/instructor/assignments/page.tsx`

```tsx
"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, FileQuestion, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { AssignmentBuilderModal } from "@/components/domain/AssignmentBuilderModal";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { isPastDue } from "@/lib/utils";
import { Assignment } from "@/lib/types";

export default function InstructorAssignmentsPage() {
  const { assignments, courses, modules, searchQuery } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [kindFilter, setKindFilter] = useState<"all" | "assignment" | "quiz">("all");
  const [moduleFilter, setModuleFilter] = useState("all");

  const moduleOptions = useMemo(() => {
    const ids = Array.from(
      new Set(assignments.map((a) => a.module_id).filter(Boolean))
    ) as string[];
    return modules.filter((m) => ids.includes(m.id));
  }, [assignments, modules]);

  const rows = assignments
    .filter((a) => kindFilter === "all" || a.kind === kindFilter)
    .filter((a) => moduleFilter === "all" || a.module_id === moduleFilter)
    .filter((a) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.module_name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const columns: Column<Assignment>[] = [
    {
      key: "title",
      header: "Assignment",
      render: (a) => (
        <div>
          <p className="font-semibold text-ink">{a.title}</p>
          <p className="text-[12px] text-muted">{a.module_name}</p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Type",
      render: (a) => (
        <Chip active={a.kind === "quiz"}>
          {a.kind === "quiz" ? "Quiz" : "Assignment"}
        </Chip>
      ),
    },
    {
      key: "due",
      header: "Deadline",
      render: (a) => (
        <span className="inline-flex items-center gap-1.5 text-[14px] text-text">
          <CalendarClock size={14} strokeWidth={1.75} />
          {a.due_date}
        </span>
      ),
    },
    {
      key: "marks",
      header: "Marks",
      render: (a) => (
        <span className="font-semibold">
          {a.pass_mark}/{a.max_score}
        </span>
      ),
    },
    {
      key: "flags",
      header: "Flags",
      render: (a) => (
        <div className="flex flex-wrap gap-1.5">
          {a.required_for_certificate && (
            <StatusPill tone="electric">Cert required</StatusPill>
          )}
          {isPastDue(a.due_date) && <StatusPill tone="rose">Past due</StatusPill>}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="instructor" title="Assignments">
      <Widget
        title="Assignments & quizzes"
        countText={`${rows.length} items`}
        rightSlot={
          <Button variant="volt" size="sm" onClick={() => setModalOpen(true)}>
            <Plus size={16} strokeWidth={2} />
            New {kindFilter === "quiz" ? "quiz" : "assignment"}
          </Button>
        }
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap gap-2">
            {(["all", "assignment", "quiz"] as const).map((k) => (
              <Chip key={k} active={kindFilter === k} onClick={() => setKindFilter(k)}>
                {k === "all" ? "All" : k === "assignment" ? "Assignments" : "Quizzes"}
              </Chip>
            ))}
          </div>
          <select
            aria-label="Filter by module"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="rounded-pill border border-line bg-surface px-3.5 h-9 text-[14px] font-medium text-text"
          >
            <option value="all">All modules</option>
            {moduleOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(a) => a.id}
          emptyText="No assignments yet. Create your first assignment or quiz."
        />
      </Widget>

      <AssignmentBuilderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        courses={courses}
        modules={modules}
      />
    </AppShell>
  );
}

```


## `app/instructor/grading/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { ExternalLink, FileArchive } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { gradeSchema } from "@/lib/validation/lessons";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Input, Textarea } from "@/components/ui/FormControls";
import { HourTimeline } from "@/components/domain/DashboardItems";
import { Submission } from "@/lib/types";

export default function InstructorGradingPage() {
  const {
    submissions,
    assignments,
    profiles,
    gradeSubmission,
    searchQuery,
    toGradeCount,
  } = useAppStore();

  const [filter, setFilter] = useState<"pending" | "graded" | "all">("pending");

  const filtered = submissions
    .filter((s) => {
      if (filter === "pending") return s.status === "submitted";
      if (filter === "graded") return s.status === "graded";
      return true;
    })
    .filter((s) => {
      if (!searchQuery) return true;
      const stu = profiles.find((p) => p.id === s.student_id);
      const asg = assignments.find((a) => a.id === s.assignment_id);
      return (
        stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asg?.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    })
    .sort((a, b) => (a.submitted_at ?? "").localeCompare(b.submitted_at ?? ""));

  const [selectedId, setSelectedId] = useState<string>("");
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeSub: Submission | null =
    filtered.find((s) => s.id === selectedId) ??
    filtered.find((s) => s.status === "submitted") ??
    filtered[0] ??
    null;
  const activeStudent = activeSub
    ? profiles.find((p) => p.id === activeSub.student_id)
    : null;
  const activeAsg = activeSub
    ? assignments.find((a) => a.id === activeSub.assignment_id)
    : null;

  const isQuiz = activeAsg?.kind === "quiz";
  void isQuiz;

  const handleSelect = (sub: Submission) => {
    setSelectedId(sub.id);
    setError("");
    setFeedback(sub.feedback ?? "");
    setScore(sub.score !== undefined ? String(sub.score) : "");
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSub || submitting) return;
    const max = activeAsg?.max_score ?? 10;
    const parsed = gradeSchema.safeParse({ score, feedback });
    if (!parsed.success) {
      const errs = parsed.error.issues
        .map((i) => i.message)
        .filter(Boolean)
        .join(" ");
      setError(errs || "Check score and feedback.");
      return;
    }
    if (parsed.data.score > max) {
      setError(`Score cannot exceed ${max} marks.`);
      return;
    }
    setError("");
    setSubmitting(true);
    gradeSubmission(activeSub.id, parsed.data.score, parsed.data.feedback);
    setTimeout(() => {
      setSubmitting(false);
      setFeedback("");
      setScore("");
    }, 500);
  };

  const githubSafe =
    activeSub?.github_url &&
    /^https:\/\/github\.com\//.test(activeSub.github_url)
      ? activeSub.github_url
      : null;

  return (
    <AppShell
      role="instructor"
      title="Grading"
      rightWidget={
        <HourTimeline
          title="Today's classes"
          blocks={[
            {
              id: "gr-1",
              hour: "15:00",
              title: `${toGradeCount} submissions waiting`,
              timeRange: "Target turnaround < 48h",
              tone: "butter",
            },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Widget
          title="Submissions"
          countText={`${filtered.length} shown`}
          className="lg:col-span-7"
          rightSlot={
            <div className="flex gap-1.5">
              {(["pending", "graded", "all"] as const).map((f) => (
                <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
                  {f === "pending" ? "Pending" : f === "graded" ? "Graded" : "All"}
                </Chip>
              ))}
            </div>
          }
        >
          {filtered.length === 0 ? (
            <div className="rounded-row bg-mint-bg p-6 text-center text-ink font-semibold">
              {filter === "pending"
                ? "All queued submissions have been graded."
                : "No submissions in this view yet."}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((sub) => {
                const stu = profiles.find((p) => p.id === sub.student_id);
                const asg = assignments.find((a) => a.id === sub.assignment_id);
                const isSelected = activeSub?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleSelect(sub)}
                    className={`w-full text-left rounded-row p-4 transition-colors flex flex-wrap items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-electric-50 border border-electric"
                        : "bg-canvas hover:bg-electric-50/60"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-[15px] text-ink">
                        {stu?.full_name}
                      </p>
                      <p className="text-[14px] text-text mt-0.5">
                        {asg?.title}
                      </p>
                      <p className="text-[12px] text-muted mt-1">
                        Submitted {sub.submitted_at}
                      </p>
                    </div>
                    {sub.status === "graded" ? (
                      <StatusPill tone="mint">
                        Graded · {sub.score}/{asg?.max_score ?? "—"}
                      </StatusPill>
                    ) : (
                      <StatusPill tone="butter">Needs grade</StatusPill>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Widget>

        <Widget title="Evaluation panel" className="lg:col-span-5">
          {!activeSub || !activeStudent || !activeAsg ? (
            <p className="text-[15px] text-muted py-8 text-center">
              Select a submission from the queue to grade.
            </p>
          ) : activeSub.status === "graded" ? (
            <div className="space-y-4">
              <div className="rounded-row bg-canvas p-4 space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                  {activeAsg.module_name}
                </p>
                <h3 className="font-heading text-[18px] font-semibold text-ink">
                  {activeStudent.full_name}
                </h3>
                <p className="text-[14px] text-text">{activeAsg.title}</p>
                <StatusPill tone="mint">
                  Graded · {activeSub.score}/{activeAsg.max_score}
                </StatusPill>
              </div>
              <div className="rounded-row bg-canvas p-4">
                <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted mb-2">
                  Feedback given
                </p>
                <p className="text-[15px] text-text whitespace-pre-line">
                  {activeSub.feedback}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGrade} className="space-y-4">
              <div className="rounded-row bg-canvas p-4 space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                  {activeAsg.module_name}
                  {activeAsg.kind === "quiz" ? " · Quiz" : ""}
                </p>
                <h3 className="font-heading text-[18px] font-semibold text-ink">
                  {activeStudent.full_name}
                </h3>
                <p className="text-[14px] text-text">{activeAsg.title}</p>
                {activeSub.github_url ? (
                  githubSafe ? (
                    <a
                      href={githubSafe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline pt-1"
                    >
                      <ExternalLink size={15} strokeWidth={1.75} />
                      <span>Open GitHub repository</span>
                    </a>
                  ) : (
                    <span className="text-[13px] text-rose font-medium pt-1 inline-block">
                      Submitted link is not a valid github.com URL.
                    </span>
                  )
                ) : activeSub.file_name ? (
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink pt-1">
                    <FileArchive size={15} strokeWidth={1.75} />
                    <span>{activeSub.file_name}</span>
                  </span>
                ) : activeSub.answers ? (
                  <p className="text-[13px] text-muted pt-1">
                    Quiz answers submitted — score is computed automatically;
                    review and adjust marks below.
                  </p>
                ) : null}
              </div>

              <Input
                label={`Score (out of ${activeAsg.max_score})`}
                type="number"
                min={0}
                max={activeAsg.max_score}
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />

              <Textarea
                label="Instructor feedback"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Note code structure, edge cases handled, and next improvement..."
              />

              {error && (
                <p role="alert" className="text-[13px] font-medium text-rose">
                  {error}
                </p>
              )}

              <Button type="submit" variant="volt" fullWidth disabled={submitting}>
                {submitting ? "Marking…" : "Mark graded"}
              </Button>
            </form>
          )}
        </Widget>
      </div>
    </AppShell>
  );
}

```


## `app/instructor/page.tsx`

```tsx
"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { StatRow, StatWidget, Widget } from "@/components/data/Widget";
import { BarChartWidget } from "@/components/data/Charts";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Badges";
import { HourTimeline, TimelineBlock } from "@/components/domain/DashboardItems";

const INSTRUCTOR_CLASSES: TimelineBlock[] = [
  {
    id: "ic-1",
    hour: "11:00",
    title: "UI/UX — Batch 03 Critique",
    timeRange: "11:00 – 12:30 · Lab 2",
    tone: "mint",
  },
  {
    id: "ic-2",
    hour: "15:00",
    title: "Express API Office Hours",
    timeRange: "15:00 – 16:00 · Portal Stream",
    tone: "electric",
  },
  {
    id: "ic-3",
    hour: "17:00",
    title: "Web Dev — Batch 04 Live Q&A",
    timeRange: "17:00 – 18:30 · React Hooks",
    tone: "butter",
  },
];

export default function InstructorDashboardPage() {
  const router = useRouter();
  const {
    batches,
    courses,
    enrollments,
    submissions,
    assignments,
    profiles,
    messages,
    toGradeCount,
    unreadDirectMessagesCount,
    searchQuery,
  } = useAppStore();

  const myStudentCount = new Set(enrollments.map((e) => e.student_id)).size;
  const myPublishedCourses = courses.filter((c) => c.status === "Published").length;
  const recentMessages = [...messages]
    .filter((m) => !m.batch_id)
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
    .slice(0, 4);

  const pendingSubmissions = submissions
    .filter((s) => s.status === "submitted")
    .filter((s) => {
      if (!searchQuery) return true;
      const stu = profiles.find((p) => p.id === s.student_id);
      const asg = assignments.find((a) => a.id === s.assignment_id);
      return (
        stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asg?.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });

  const batchBars = batches.slice(0, 4).map((b, i) => ({
    label: b.name.split(" — ")[0],
    value: b.completion_pct,
    isBest: i === 0,
  }));

  return (
    <AppShell
      role="instructor"
      title="Instructor Dashboard"
      rightWidget={
        <HourTimeline title="Today's classes" blocks={INSTRUCTOR_CLASSES} />
      }
    >
      <StatRow>
        <StatWidget
          label="My active students"
          value={myStudentCount}
          meta={`${batches.length} active batches`}
        />
        <StatWidget
          label="My published courses"
          value={myPublishedCourses}
          meta="Open builder →"
          onClick={() => router.push("/instructor/courses")}
        />
        <StatWidget
          label="To grade"
          value={toGradeCount}
          meta="Review queue →"
          highlight
          onClick={() => router.push("/instructor/grading")}
        />
        <StatWidget
          label="Unread messages"
          value={unreadDirectMessagesCount}
          meta="Open inbox →"
          onClick={() => router.push("/instructor/messages")}
        />
      </StatRow>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5">
          <BarChartWidget
            title="Batch progress"
            countText="4 cohorts"
            data={batchBars}
            footerText="Web Dev — Batch 04 leads at 80% module completion"
          />
        </div>

        <Widget
          title="Grading queue"
          countText={`${pendingSubmissions.length} shown`}
          actionLabel="Open full queue"
          actionHref="/instructor/grading"
          className="lg:col-span-7"
        >
          <div className="space-y-2.5">
            {pendingSubmissions.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                All visible submissions are graded.
              </p>
            ) : (
              pendingSubmissions.map((sub) => {
                const student = profiles.find((p) => p.id === sub.student_id);
                const asg = assignments.find((a) => a.id === sub.assignment_id);
                return (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[15px] text-ink truncate">
                        {student?.full_name} · {asg?.title}
                      </p>
                      <p className="text-[13px] text-muted mt-0.5">
                        Submitted {sub.submitted_at}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <StatusPill tone="butter">Waiting</StatusPill>
                      <Link href={`/instructor/grading?sub=${sub.id}`}>
                        <Button variant="electric" size="sm">
                          Grade
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Widget>

        {/* Recent student messages */}
        <Widget
          title="Recent student messages"
          countText={`${recentMessages.length} latest`}
          actionLabel="Open inbox"
          actionHref="/instructor/messages"
          className="lg:col-span-12"
        >
          {recentMessages.length === 0 ? (
            <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
              No direct messages yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recentMessages.map((m) => {
                const sender = profiles.find((p) => p.id === m.sender_id);
                return (
                  <div
                    key={m.id}
                    className="rounded-row bg-canvas px-4 py-3"
                  >
                    <p className="text-[13px] font-semibold text-muted">
                      {sender?.full_name ?? "Student"} · {m.sent_at}
                    </p>
                    <p className="text-[15px] text-text mt-1 line-clamp-2">
                      {m.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Widget>
      </div>
    </AppShell>
  );
}

```


## `app/login/page.tsx`

```tsx
"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Role } from "@/lib/types";
import { DEMO_CREDENTIALS } from "@/lib/auth/demo";
import { loginSchema } from "@/lib/validation/schemas";
import * as authApi from "@/lib/api/auth";
import { SegmentedControl } from "@/components/ui/Tabs";
import { Input } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { ClayThumbsUp, IsoLaptop } from "@/components/illustrations";

const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  instructor: "/instructor",
  admin: "/admin",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState(DEMO_CREDENTIALS.student.email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS.student.password);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSwitch = (nextRole: Role) => {
    setRole(nextRole);
    setEmail(DEMO_CREDENTIALS[nextRole].email);
    setPassword(DEMO_CREDENTIALS[nextRole].password);
    setEmailError("");
    setPasswordError("");
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email") setEmailError(issue.message);
        if (issue.path[0] === "password") setPasswordError(issue.message);
      }
      return;
    }
    setEmailError("");
    setPasswordError("");

    setSubmitting(true);
    const result = await authApi.login({
      role,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (!result.ok) {
      // Generic message — never reveal which field failed.
      setFormError(result.error || "Email or password is incorrect.");
      return;
    }

    const next = searchParams.get("next");
    const target =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : ROLE_HOME[role];
    // Full reload so the app provider re-bootstraps with the new session.
    window.location.href = target;
    void router;
  };

  return (
    <div className="min-h-screen bg-canvas p-4 sm:p-6 lg:p-10 flex items-center justify-center">
      <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left --electric panel */}
        <div
          data-surface="electric"
          className="lg:col-span-6 rounded-frame bg-electric text-white p-8 sm:p-10 flex flex-col justify-between overflow-visible"
        >
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-white/85 hover:text-volt mb-8"
            >
              <ArrowLeft size={16} strokeWidth={1.75} />
              <span>Back to academy home</span>
            </Link>

            <div className="flex items-center gap-2.5 mb-6">
              <span className="w-8 h-8 rounded-[10px] bg-volt inline-flex items-center justify-center">
                <span className="w-3 h-3 rounded-[3px] bg-ink inline-block" />
              </span>
              <span className="font-display text-[20px] font-bold text-white">
                Forgeline
              </span>
            </div>

            <h1 className="font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold leading-tight text-white">
              One portal for lessons, fees and batch updates.
            </h1>
          </div>

          <div className="flex items-end justify-between pt-8 pointer-events-none">
            <IsoLaptop className="w-40 h-40 sm:w-44 sm:h-44" />
            <ClayThumbsUp className="w-28 h-28 sm:w-32 sm:h-32 -mb-4" />
          </div>
        </div>

        {/* Right white form panel */}
        <div className="lg:col-span-6 rounded-frame bg-surface p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <h2 className="font-heading text-[26px] font-semibold text-ink">
                Sign in to portal
              </h2>
              <p className="text-[15px] text-muted mt-1">
                Switch role below to pre-fill demo credentials.
              </p>
            </div>

            <SegmentedControl
              value={role}
              onChange={handleRoleSwitch}
              options={[
                { value: "student", label: "Student" },
                { value: "instructor", label: "Instructor" },
                { value: "admin", label: "Admin" },
              ]}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
              />
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={passwordError}
                  className="pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-[34px] w-9 h-9 rounded-pill text-muted hover:text-ink inline-flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff size={17} strokeWidth={1.75} />
                  ) : (
                    <Eye size={17} strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-[14px] font-medium text-rose"
                >
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                variant="volt"
                fullWidth
                size="lg"
                disabled={submitting}
              >
                {submitting ? "Signing in…" : (
                  <>
                    Sign in as <span className="capitalize">{role}</span>
                  </>
                )}
              </Button>
            </form>
          </div>

          <div className="pt-6 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <Link
              href="/verify/FGL-2026-0418"
              className="font-semibold text-electric hover:underline"
            >
              Verify a certificate
            </Link>
            <span className="text-muted">Johar Town Campus · Lahore</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

```


## `app/not-found.tsx`

```tsx
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ink p-3 md:p-6 flex items-center justify-center">
      <div className="w-full max-w-[720px] rounded-panel bg-lilac-bg p-8 sm:p-12 flex flex-col items-center text-center gap-5">
        <span className="w-14 h-14 rounded-pill bg-electric-50 text-electric inline-flex items-center justify-center">
          <Compass size={26} strokeWidth={1.75} />
        </span>
        <div className="space-y-2">
          <p className="font-display font-bold text-[14px] uppercase tracking-[0.08em] text-electric">
            404 — Page not found
          </p>
          <h1 className="font-display font-semibold text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink">
            This lesson doesn&apos;t exist
          </h1>
          <p className="text-[16px] text-text max-w-[46ch]">
            The link may be outdated or the page may have moved. Head back to
            the academy home or sign in to your portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/">
            <Button variant="electric">Back to academy home</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline">Sign in</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

```


## `app/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, X } from "lucide-react";
import * as analyticsApi from "@/lib/api/analytics";
import { Course, CourseCategory } from "@/lib/types";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import { ArrowCircle, Button } from "@/components/ui/Button";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { SegmentedControl, Tabs } from "@/components/ui/Tabs";
import { Drawer } from "@/components/ui/Overlays";
import { Input, Select } from "@/components/ui/FormControls";
import { ProgressRing } from "@/components/data/Progress";
import { BannerTheme, CourseBanner } from "@/components/domain/CourseBanners";
import { VerifyForm } from "@/components/domain/CertificateAndReceipt";
import { IsoLaptop } from "@/components/illustrations";
import { formatPKR } from "@/lib/utils";

const TOPIC_CHIPS = [
  "HTML & CSS",
  "JavaScript",
  "React",
  "Node.js",
  "Python",
  "SQL",
  "Figma",
  "Git",
  "Linux",
  "Networking",
];

const BANNER_THEMES: BannerTheme[] = [
  "white",
  "ink",
  "electric",
  "lilac",
  "volt",
];

const BATCH_STEPS = [
  {
    num: "01",
    week: "Week 0",
    title: "Register at the front desk",
    note: "Choose a morning, evening, or weekend cohort in Lahore or online.",
    bg: "bg-butter-bg text-ink",
  },
  {
    num: "02",
    week: "Week 1",
    title: "Join your batch",
    note: "Join your 25-person cohort channel and weekly live schedule.",
    bg: "bg-electric-50 text-ink",
  },
  {
    num: "03",
    week: "Weeks 2–20",
    title: "Watch recorded lessons",
    note: "Rewatch HD lectures, download lab starters, practice weekly sprints, and track module completion.",
    bg: "bg-mint-bg text-ink",
  },
  {
    num: "04",
    week: "Ongoing",
    title: "Submit & get graded",
    note: "Push GitHub repos and get line-by-line mentor feedback.",
    bg: "bg-lilac-bg text-ink",
  },
  {
    num: "05",
    week: "Final week",
    title: "Receive your certificate",
    note: "Unlock your verified credential with a public lookup ID.",
    bg: "bg-volt text-ink",
  },
];

type Catalog = Awaited<ReturnType<typeof analyticsApi.getPublicCatalog>>;

export default function LandingPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);

  useEffect(() => {
    analyticsApi
      .getPublicCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  const COURSES = catalog?.courses ?? [];
  const LEARNING_TRACKS = catalog?.tracks ?? [];
  const MODULES = catalog?.modules ?? [];
  const LESSONS = catalog?.lessons ?? [];
  const INSTRUCTORS = catalog?.instructors ?? [];
  const ACADEMY_STATS = catalog?.stats ?? {
    activeStudents: 0,
    publishedCourses: 0,
    avgBatchCompletion: 0,
    activeBatchesCount: 0,
    basePendingDuesPkr: 0,
    baseInstructorToGradeCount: 0,
  };

  const [categoryFilter, setCategoryFilter] = useState<"All" | CourseCategory>(
    "All"
  );
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [activeTrackId, setActiveTrackId] = useState("");

  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCourse, setLeadCourse] = useState("");
  const [leadError, setLeadError] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  useEffect(() => {
    if (catalog && !leadCourse) setLeadCourse(catalog.courses[0]?.id ?? "");
    if (catalog && !activeTrackId) {
      setActiveTrackId(catalog.tracks[0]?.id ?? "");
    }
  }, [catalog, leadCourse, activeTrackId]);

  const filteredCourses = COURSES.filter((c) => {
    if (categoryFilter !== "All" && c.category !== categoryFilter) {
      return false;
    }
    if (topicFilter && !c.topics.includes(topicFilter)) {
      return false;
    }
    return true;
  });

  const handleTopicClick = (topic: string) => {
    setCategoryFilter("All");
    setTopicFilter((prev) => (prev === topic ? null : topic));
    const el = document.getElementById("courses");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const activeTrack =
    LEARNING_TRACKS.find((t) => t.id === activeTrackId) ??
    LEARNING_TRACKS[0];

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) {
      setLeadError("Please enter your full name and phone number.");
      return;
    }
    if (leadPhone.replace(/\D/g, "").length < 10) {
      setLeadError("Enter a valid Pakistani mobile number (e.g. 0300 4189201).");
      return;
    }
    setLeadError("");
    setLeadSubmitted(true);
  };

  const drawerModules = selectedCourse
    ? MODULES.filter((m) => m.course_id === selectedCourse.id)
    : [];
  const drawerLessons = selectedCourse
    ? LESSONS.filter((l) => l.course_id === selectedCourse.id)
    : [];
  const drawerInstructor = selectedCourse
    ? INSTRUCTORS.find((p) => p.id === selectedCourse.instructor_id)
    : null;

  if (!catalog) {
    return (
      <LandingFrame>
        <LandingNav />
        <div className="rounded-panel bg-graphite p-10 sm:p-14 space-y-4">
          <div className="h-10 w-2/3 rounded-pill bg-white/10 animate-pulse" />
          <div className="h-6 w-1/2 rounded-pill bg-white/10 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-40 rounded-panel bg-white/10 animate-pulse"
              />
            ))}
          </div>
        </div>
      </LandingFrame>
    );
  }

  return (
    <LandingFrame>
      {/* 1. NAV */}
      <LandingNav />

      {/* 2. HERO — --graphite rounded block, 7/5 split, left-aligned */}
      <section
        data-surface="dark"
        className="rounded-panel bg-graphite text-white p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center rounded-pill bg-volt text-ink px-4 py-1.5 text-[14px] font-bold tracking-[0.04em]">
              ENROLMENT OPEN · BATCH 05 STARTS 05 JAN 2027
            </span>

            <h1 className="font-display font-bold text-[clamp(2.25rem,4.6vw+0.75rem,4.75rem)] leading-[1.02] tracking-[-0.02em] text-white">
              Learn to code with a batch, a mentor and a deadline.
            </h1>

            <p className="text-[18px] leading-[1.6] text-white/80 max-w-[60ch]">
              Recorded lessons you can rewatch, assignments your instructor
              actually grades, fee instalments you can track, and a certificate
              anyone can verify.
            </p>

            {/* ONE primary pill + underlined text link */}
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <a
                href="#courses"
                className="group inline-flex items-center gap-3 rounded-pill bg-volt text-ink pl-6 pr-2 py-2 font-semibold text-[16px] active:scale-[0.97] transition-transform"
              >
                <span>See the courses</span>
                <ArrowCircle tone="ink" size="md" rotateOnGroupHover />
              </a>

              <Link
                href="/login"
                className="text-[16px] font-semibold text-white underline underline-offset-4 hover:text-volt transition-colors"
              >
                Already enrolled? Sign in →
              </Link>
            </div>

            {/* Outlined topic chips */}
            <div className="flex flex-wrap gap-2 pt-2">
              {TOPIC_CHIPS.map((topic) => (
                <Chip
                  key={topic}
                  darkSurface
                  active={topicFilter === topic}
                  onClick={() => handleTopicClick(topic)}
                >
                  {topic}
                </Chip>
              ))}
            </div>
          </div>

          {/* Right 5 cols: Enlarged Student Dashboard Preview (min-h 420px, -3deg tilt, 180px laptop bottom-left) */}
          <div className="lg:col-span-5 relative pb-12 sm:pb-10 lg:pb-8">
            <div className="relative rounded-panel bg-surface text-ink p-5 sm:p-6 min-h-[420px] flex flex-col justify-between gap-4 lg:-rotate-3">
              {/* Top row: Receipt chip + Profile */}
              <div>
                <div className="inline-flex items-center gap-2 rounded-pill bg-surface border border-line px-3.5 py-1.5 text-[14px] font-bold text-ink shadow-subtle mb-4">
                  <span className="w-2.5 h-2.5 rounded-pill bg-mint shrink-0" />
                  <span>Receipt FGL-R-1182 · PKR 15,000 · Paid</span>
                </div>

                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="w-11 h-11 rounded-pill bg-electric text-white text-[14px] font-bold inline-flex items-center justify-center shrink-0">
                    HR
                  </span>
                  <div>
                    <p className="font-heading text-[16px] font-semibold text-ink">
                      Hamza Rauf
                    </p>
                    <p className="text-[14px] text-muted">
                      Web Dev — Batch 04
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 items-end py-4">
                  <ProgressRing
                    value={68}
                    size={58}
                    strokeWidth={5}
                    label="UI/UX"
                  />
                  <ProgressRing
                    value={80}
                    size={76}
                    strokeWidth={7}
                    label="Web Dev"
                  />
                  <ProgressRing
                    value={54}
                    size={58}
                    strokeWidth={5}
                    label="Data"
                  />
                </div>
              </div>

              {/* Continue lessons preview */}
              <div className="space-y-2 pt-3 border-t border-line">
                <p className="font-heading text-[15px] font-semibold text-ink">
                  Continue lessons
                </p>
                <div className="flex items-center justify-between gap-2 rounded-row bg-mint-bg px-3.5 py-2 text-[14px]">
                  <span className="font-semibold text-ink truncate">
                    24. Custom Hooks
                  </span>
                  <StatusPill tone="mint">Complete</StatusPill>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-row bg-electric-50 px-3.5 py-2 text-[14px]">
                  <span className="font-semibold text-ink truncate">
                    25. Express Routing
                  </span>
                  <StatusPill tone="electric">Due 3d</StatusPill>
                </div>
              </div>

              {/* Today's activity widget with 2 colored blocks */}
              <div className="space-y-2 pt-3 border-t border-line">
                <p className="font-heading text-[15px] font-semibold text-ink">
                  Today&apos;s activity
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-row bg-electric-50 border-l-4 border-electric px-3 py-2">
                    <p className="text-[14px] font-semibold text-ink leading-tight">
                      14:00 · API Due
                    </p>
                  </div>
                  <div className="rounded-row bg-butter-bg border-l-4 border-butter px-3 py-2">
                    <p className="text-[14px] font-semibold text-ink leading-tight">
                      16:00 · Hooks Q&amp;A
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 180px 3D Laptop fully visible overlapping bottom-left corner */}
            <div className="absolute -bottom-6 -left-3 sm:-bottom-8 sm:-left-8 z-20 pointer-events-none">
              <IsoLaptop className="w-[140px] h-[140px] sm:w-[180px] sm:h-[180px]" />
            </div>
          </div>
        </div>
      </section>

      {/* 3. "01 — Courses" — --surface block */}
      <section
        id="courses"
        className="rounded-panel bg-surface p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px] space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric mb-2">
                01 — Courses
              </p>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                Structured tracks for Batch 05
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                value={categoryFilter}
                onChange={(val) => {
                  setCategoryFilter(val);
                  setTopicFilter(null);
                }}
                options={[
                  { value: "All", label: "All" },
                  { value: "Development", label: "Development" },
                  { value: "Design", label: "Design" },
                  { value: "Data", label: "Data" },
                  { value: "Security", label: "Security" },
                ]}
              />
            </div>
          </div>

          {topicFilter && (
            <div className="flex items-center gap-3">
              <span className="text-[15px] text-muted">
                Filtered by topic:{" "}
                <strong className="text-ink">{topicFilter}</strong>
              </span>
              <button
                type="button"
                onClick={() => setTopicFilter(null)}
                className="inline-flex items-center gap-1 rounded-pill bg-canvas px-3.5 py-1.5 text-[14px] font-semibold text-ink hover:bg-electric-50"
              >
                <X size={15} strokeWidth={1.75} />
                Clear topic
              </button>
            </div>
          )}

          {/* Full-width stacked course banners */}
          <div className="space-y-6">
            {filteredCourses.map((course, idx) => (
              <CourseBanner
                key={course.id}
                course={course}
                theme={BANNER_THEMES[idx % BANNER_THEMES.length]}
                onOpenDetail={(c) => setSelectedCourse(c)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. "02 — Learning tracks" — --canvas block */}
      <section className="rounded-panel bg-canvas p-6 sm:p-10 lg:p-12">
        <div className="mx-auto max-w-[1280px] space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric mb-2">
                02 — Learning tracks
              </p>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                What you build inside each track
              </h2>
            </div>

            <Tabs
              value={activeTrack.id}
              onChange={setActiveTrackId}
              items={LEARNING_TRACKS.map((t) => ({ id: t.id, label: t.label }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeTrack.tiles.map((tile) => {
              const matchedCourse = COURSES.find((c) => c.id === tile.courseId);
              return (
                <button
                  key={tile.title}
                  type="button"
                  onClick={() =>
                    matchedCourse && setSelectedCourse(matchedCourse)
                  }
                  className="group text-left rounded-panel bg-surface p-6 flex flex-col justify-between gap-4 hover:bg-electric-50/60 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-[20px] font-semibold text-ink">
                      {tile.title}
                    </h3>
                    <ArrowCircle tone="volt" size="md" rotateOnGroupHover />
                  </div>
                  <p className="text-[16px] text-text leading-relaxed max-w-[52ch]">
                    {tile.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. "03 — How a batch runs" — full --ink block with real weighted time track */}
      <section
        id="how-it-works"
        data-surface="dark"
        className="rounded-panel bg-ink text-white p-6 sm:p-10 lg:p-12"
      >
        <div className="mx-auto max-w-[1280px] space-y-8">
          <div>
            <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-volt mb-2">
              03 — How a batch runs
            </p>
            <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-white">
              Five steps from admission to verified certificate
            </h2>
          </div>

          {/* Real Time Track: Desktop 2px horizontal line + week markers + variable-width blocks (step 3 widest); Mobile 2px vertical line */}
          <div className="relative">
            {/* Desktop continuous 2px horizontal track line */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-[34px] inset-x-0 h-[2px] bg-white/30"
            />
            {/* Mobile continuous 2px vertical track line */}
            <div
              aria-hidden="true"
              className="md:hidden absolute top-3 bottom-3 left-[7px] w-[2px] bg-white/30"
            />

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.75fr_1.1fr_1.1fr] gap-4 relative">
              {BATCH_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="pl-7 md:pl-0 relative flex flex-col gap-3"
                >
                  {/* Week marker + node dot on the 2px line */}
                  <div className="flex items-center md:flex-col md:items-start gap-2.5">
                    <span className="text-[14px] font-semibold text-volt md:min-h-[22px]">
                      {step.week}
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-4 h-4 rounded-pill bg-volt ring-4 ring-ink shrink-0 absolute left-0 top-1 md:static"
                    />
                  </div>

                  {/* Colored block sitting on the track */}
                  <div
                    className={`rounded-widget p-5 flex-1 flex flex-col justify-between gap-2.5 ${step.bg}`}
                  >
                    <span className="font-display text-[15px] font-bold">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="font-heading text-[18px] font-semibold leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[16px] text-ink/85 mt-1.5 leading-snug">
                        {step.note}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Volt stat pills */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {ACADEMY_STATS.activeStudents} students
            </span>
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {ACADEMY_STATS.avgBatchCompletion}% average completion
            </span>
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {ACADEMY_STATS.activeBatchesCount} active batches
            </span>
          </div>

          {/* Local hiring partner wordmarks (high contrast >=4.5:1 on --ink) */}
          <div className="pt-5 border-t border-white/15">
            <p className="text-[14px] uppercase tracking-[0.06em] font-semibold text-white/75 mb-4">
              Graduates hired by teams at
            </p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 font-display text-[17px] font-semibold text-white/70">
              <span>Kodecraft Labs</span>
              <span>Saffron Digital</span>
              <span>Indus Cloudworks</span>
              <span>Tessera Studio</span>
              <span>Ravi Systems</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. "04 — Verify a certificate" — --lilac-bg block, 7/5 split */}
      <section
        id="verify"
        className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px]">
          <VerifyForm
            leftHeader={
              <div className="space-y-3">
                <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric">
                  04 — Verify a certificate
                </p>
                <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                  Check any Forgeline graduate credential
                </h2>
                <p className="text-[16px] text-text max-w-[54ch]">
                  Enter a certificate ID to check completion standing, batch
                  date, and issuing instructor, or{" "}
                  <Link
                    href="/verify/FGL-2026-0418"
                    className="font-semibold text-electric hover:underline"
                  >
                    open the standalone verifier →
                  </Link>
                </p>
              </div>
            }
          />
        </div>
      </section>

      {/* 7. CTA BAND — solid --electric rounded block */}
      <section
        id="apply"
        data-surface="electric"
        className="rounded-panel bg-electric text-white p-6 sm:p-10 lg:p-12"
      >
        <div className="mx-auto max-w-[1280px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <span className="inline-block rounded-pill bg-volt text-ink px-4 py-1 text-[14px] font-bold">
              ADMISSIONS DESK · JOHAR TOWN
            </span>
            <h2 className="font-display font-semibold text-[clamp(1.6rem,2.6vw,2.35rem)] leading-tight text-white">
              Questions about fees or batch timings? Talk to the front desk.
            </h2>
            <p className="text-[16px] text-white/85 max-w-[48ch]">
              Leave your phone number and chosen track. Our admissions
              coordinator calls back within one working day with instalment
              dates and lab seat availability.
            </p>
          </div>

          <div className="lg:col-span-6">
            {leadSubmitted ? (
              <div className="rounded-panel bg-surface text-ink p-6 space-y-2">
                <div className="inline-flex items-center gap-2 text-mint font-semibold text-[16px]">
                  <CheckCircle2 size={20} strokeWidth={2} />
                  <span>Request received</span>
                </div>
                <p className="text-[16px] text-text">
                  Thanks, <strong>{leadName}</strong>. Our front desk will reach
                  out to <strong>{leadPhone}</strong> with Batch 05 timings.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLeadSubmitted(false);
                    setLeadName("");
                    setLeadPhone("");
                  }}
                  className="text-[14px] font-semibold text-electric underline pt-1"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleLeadSubmit}
                className="rounded-panel bg-surface text-ink p-5 sm:p-6 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Full name"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="e.g. Hamza Rauf"
                  />
                  <Input
                    label="Phone number"
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="0300 4189201"
                  />
                </div>
                <Select
                  label="Course interest"
                  value={leadCourse}
                  onChange={(e) => setLeadCourse(e.target.value)}
                  options={COURSES.map((c) => ({
                    value: c.id,
                    label: `${c.title} (${formatPKR(c.fee_pkr)})`,
                  }))}
                />
                {leadError && (
                  <p className="text-[14px] font-medium text-rose">
                    {leadError}
                  </p>
                )}
                <Button type="submit" variant="ink" fullWidth>
                  Request callback from front desk
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 8. FOOTER — --graphite inside --ink */}
      <footer
        data-surface="dark"
        className="rounded-panel bg-graphite text-white p-6 sm:p-10"
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-white/15">
            <div className="md:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[8px] bg-electric inline-flex items-center justify-center">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-volt inline-block" />
                </span>
                <span className="font-display text-[19px] font-bold text-white">
                  Forgeline Academy
                </span>
              </div>
              <p className="text-[16px] text-white/80 max-w-sm">
                42-B Block H3, Johar Town, Lahore · Mon–Sat, 10:00 AM – 8:00 PM
                PKT · admissions@forgeline.edu.pk
              </p>
            </div>

            <div className="space-y-2 text-[15px]">
              <p className="font-semibold text-white mb-2">Academy</p>
              <a
                href="#courses"
                className="block text-white/80 hover:text-volt"
              >
                Courses
              </a>
              <a
                href="#how-it-works"
                className="block text-white/80 hover:text-volt"
              >
                How a batch runs
              </a>
              <Link
                href="/verify/FGL-2026-0418"
                className="block text-white/80 hover:text-volt"
              >
                Verify certificate
              </Link>
            </div>

            <div className="space-y-2 text-[15px]">
              <p className="font-semibold text-white mb-2">Portal Access</p>
              <Link
                href="/login"
                className="block text-white/80 hover:text-volt"
              >
                Sign in
              </Link>
              <Link
                href="/student"
                className="block text-white/80 hover:text-volt"
              >
                Student demo
              </Link>
              <Link
                href="/instructor"
                className="block text-white/80 hover:text-volt"
              >
                Instructor demo
              </Link>
              <Link
                href="/admin"
                className="block text-white/80 hover:text-volt"
              >
                Admin demo
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-[14px] text-white/75">
            <span>© 2026 Forgeline Academy. All rights reserved.</span>
            <span>Lahore Campus &amp; Live Remote Cohorts</span>
          </div>
        </div>
      </footer>

      {/* Course Detail Drawer */}
      <Drawer
        open={Boolean(selectedCourse)}
        onClose={() => setSelectedCourse(null)}
        title={selectedCourse?.title ?? "Course syllabus"}
        subtitle={`${selectedCourse?.category ?? ""} · ${
          selectedCourse?.duration_label ?? ""
        }`}
        widthClass="max-w-lg"
      >
        {selectedCourse && (
          <div className="space-y-6">
            <p className="text-[16px] text-text leading-relaxed">
              {selectedCourse.description}
            </p>

            <div className="rounded-row bg-canvas p-4 space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="text-muted">Lead instructor</span>
                <strong className="text-ink">
                  {drawerInstructor?.full_name ?? "Ayesha Tariq"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Batch timing</span>
                <strong className="text-ink">
                  {selectedCourse.schedule_summary}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Tuition &amp; instalments</span>
                <strong className="text-electric">
                  {formatPKR(selectedCourse.fee_pkr)} ·{" "}
                  {selectedCourse.instalments_count} instalments
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Next start date</span>
                <strong className="text-ink">
                  {selectedCourse.next_batch_date} ({selectedCourse.seats_left}{" "}
                  seats left)
                </strong>
              </div>
            </div>

            <div>
              <h3 className="font-heading text-[16px] font-semibold text-ink mb-3">
                Curriculum modules
              </h3>
              <div className="space-y-2.5">
                {drawerModules.map((mod) => {
                  const modLessons = drawerLessons.filter(
                    (l) => l.module_id === mod.id
                  );
                  return (
                    <div
                      key={mod.id}
                      className="rounded-row border border-line p-3.5"
                    >
                      <p className="font-semibold text-[15px] text-ink">
                        {mod.title}
                      </p>
                      <ul className="mt-2 space-y-1 text-[14px] text-muted">
                        {modLessons.map((les) => (
                          <li key={les.id}>
                            • Lesson {les.lesson_number}: {les.title} (
                            {les.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              variant="volt"
              fullWidth
              onClick={() => {
                setLeadCourse(selectedCourse.id);
                setSelectedCourse(null);
                document
                  .getElementById("apply")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Apply for {selectedCourse.title}
            </Button>
          </div>
        )}
      </Drawer>
    </LandingFrame>
  );
}

```


## `app/student/assignments/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { ExternalLink, FileQuestion, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { QuizModal } from "@/components/domain/QuizModal";
import { isPastDue } from "@/lib/utils";
import { validateFile, githubUrlSchema } from "@/lib/validation/common";
import { Widget } from "@/components/data/Widget";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Overlays";
import { Input } from "@/components/ui/FormControls";
import { HourTimeline } from "@/components/domain/DashboardItems";
import { Assignment, Submission } from "@/lib/types";

export default function StudentAssignmentsPage() {
  const {
    assignments,
    submissions,
    courses,
    submitAssignment,
    searchQuery,
    scope,
    quizQuestions,
  } = useAppStore();

  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    null
  );
  const [quizAssignment, setQuizAssignment] = useState<Assignment | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const studentRows = assignments
    .map((asg) => {
      const sub = submissions.find(
        (s) => s.assignment_id === asg.id && s.student_id === scope.userId
      );
      const course = courses.find((c) => c.id === asg.course_id);
      return { asg, sub, course };
    })
    .filter(({ asg }) =>
      searchQuery
        ? asg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          asg.module_name.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .sort((a, b) => a.asg.due_date.localeCompare(b.asg.due_date));

  const activeAssignment = assignments.find((a) => a.id === activeAssignmentId);
  const late = activeAssignment ? isPastDue(activeAssignment.due_date) : false;

  const openSubmitModal = (asgId: string) => {
    setActiveAssignmentId(asgId);
    setGithubUrl("");
    setFile(null);
    setFormError("");
  };

  const handleFilePick = (f: File | null) => {
    if (!f) return;
    const check = validateFile(f, "submission");
    if (!check.ok) {
      setFormError(check.error);
      setFile(null);
      return;
    }
    setFormError("");
    setFile(f);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignmentId || submitting) return;
    const asg = assignments.find((a) => a.id === activeAssignmentId);
    if (!asg) return;

    const trimmedUrl = githubUrl.trim();
    const wantsGithub = asg.submission_type !== "file" && trimmedUrl.length > 0;
    const wantsFile = asg.submission_type !== "github" && file !== null;

    if (asg.submission_type !== "github" && !file && !trimmedUrl) {
      setFormError(
        asg.submission_type === "file"
          ? "Attach a PDF or ZIP file to submit."
          : "Provide a GitHub link or attach a file."
      );
      return;
    }
    if (wantsGithub) {
      const parsed = githubUrlSchema.safeParse(trimmedUrl);
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Invalid GitHub link.");
        return;
      }
    }
    if (asg.submission_type === "github" && !trimmedUrl) {
      setFormError("A GitHub link is required for this assignment.");
      return;
    }
    if (asg.submission_type === "file" && !file) {
      setFormError("Attach a file to submit this assignment.");
      return;
    }

    setFormError("");
    setSubmitting(true);
    submitAssignment(activeAssignmentId, {
      github_url: wantsGithub ? trimmedUrl : undefined,
      file_name: wantsFile && file ? file.name : undefined,
    });
    setTimeout(() => {
      setSubmitting(false);
      setActiveAssignmentId(null);
    }, 500);
  };

  const upcomingDeadlines = studentRows
       .filter(({ asg, sub }) => sub?.status !== "graded")
    .slice(0, 3)
    .map(({ asg }) => ({
      id: asg.id,
      hour: asg.due_date,
      title: asg.title,
      timeRange: `Due ${asg.due_date}`,
      tone: "butter" as const,
    }));

  return (
    <AppShell
      role="student"
      title="Assignments"
      rightWidget={
        <HourTimeline
          title="Upcoming deadlines"
          blocks={
            upcomingDeadlines.length
              ? upcomingDeadlines
              : [
                  {
                    id: "dl-none",
                    hour: "—",
                    title: "No open deadlines",
                    timeRange: "All caught up",
                    tone: "mint" as const,
                  },
                ]
          }
        />
      }
    >
      <Widget
        title="Course assignments"
        countText={`${studentRows.length} items · sorted by deadline`}
      >
        <div className="space-y-3">
          {studentRows.length === 0 && (
            <p className="rounded-row bg-canvas px-4 py-8 text-center text-[15px] text-muted">
              No assignments published for your courses yet.
            </p>
          )}
          {studentRows.map(({ asg, sub, course }) => {
            const status = sub?.status ?? "not_submitted";
            const isLate =
              status === "not_submitted" && isPastDue(asg.due_date);
            const isQuiz = asg.kind === "quiz";
            const safeGithub =
              sub?.github_url &&
              /^https:\/\/github\.com\//.test(sub.github_url)
                ? sub.github_url
                : null;
            return (
              <div
                key={asg.id}
                className="rounded-row bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-electric">
                      {course?.title}
                    </span>
                    <span className="text-[12px] text-muted">
                      · {asg.module_name}
                    </span>
                    {isQuiz && (
                      <StatusPill tone="electric">Quiz</StatusPill>
                    )}
                    {asg.required_for_certificate && (
                      <StatusPill tone="butter">Cert required</StatusPill>
                    )}
                  </div>
                  <h3 className="font-heading text-[17px] font-semibold text-ink">
                    {asg.title}
                  </h3>
                  <p className="text-[14px] text-text max-w-[60ch]">
                    {asg.instructions}
                  </p>
                  {sub?.feedback && (
                    <p className="text-[13px] font-medium text-mint pt-1">
                      Instructor note: {sub.feedback}
                    </p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0">
                  <div className="flex flex-wrap items-center gap-2 justify-end">
                    <span className="text-[13px] font-medium text-muted">
                      Due {asg.due_date}
                    </span>
                    {isLate && <StatusPill tone="rose">Late</StatusPill>}
                    {status === "graded" ? (
                      <StatusPill tone="mint">
                        Graded {sub?.score}/{asg.max_score}
                        {sub && sub.score !== undefined && sub.score >= asg.pass_mark
                          ? " · Passed"
                          : sub && sub.score !== undefined
                          ? " · Below pass mark"
                          : ""}
                      </StatusPill>
                    ) : status === "submitted" ? (
                      <StatusPill tone="electric">Submitted</StatusPill>
                    ) : (
                      <StatusPill tone={isLate ? "rose" : "butter"}>
                        {isLate ? "Not submitted · Late" : "Not submitted"}
                      </StatusPill>
                    )}
                  </div>

                  {status === "not_submitted" && isQuiz ? (
                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() => setQuizAssignment(asg)}
                    >
                      <FileQuestion size={15} strokeWidth={1.75} />
                      Take quiz
                    </Button>
                  ) : status === "not_submitted" ? (
                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() => openSubmitModal(asg.id)}
                    >
                      <Upload size={15} strokeWidth={1.75} />
                      {isLate ? "Submit late" : "Submit work"}
                    </Button>
                  ) : status === "submitted" && isQuiz ? (
                    <span className="text-[13px] font-medium text-muted">
                      Awaiting instructor review
                    </span>
                  ) : safeGithub ? (
                    <a
                      href={safeGithub}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-electric hover:underline"
                    >
                      <span>View submission</span>
                      <ExternalLink size={14} strokeWidth={1.75} />
                    </a>
                  ) : (
                    <span className="text-[13px] font-medium text-muted">
                      {sub?.file_name ?? "Submitted"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Widget>

      {/* Submit modal */}
      <Modal
        open={Boolean(activeAssignment)}
        onClose={() => setActiveAssignmentId(null)}
        title={late ? "Submit late work" : "Submit assignment"}
        subtitle={activeAssignment?.title}
      >
        {activeAssignment && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {late && (
              <p className="rounded-row bg-rose-bg px-4 py-3 text-[14px] font-medium text-rose">
                The deadline ({activeAssignment.due_date}) has passed. Your
                submission will be marked as late.
              </p>
            )}
            {activeAssignment.submission_type !== "file" && (
              <Input
                label="GitHub repository URL"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/project-repo"
              />
            )}
            {activeAssignment.submission_type !== "github" && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="assignment-file"
                  className="text-[14px] font-semibold text-ink"
                >
                  Upload file (PDF or ZIP, ≤ 20 MB)
                </label>
                <input
                  id="assignment-file"
                  type="file"
                  accept=".pdf,.zip"
                  onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                  className="rounded-row border border-line bg-canvas p-2.5 text-[14px] text-text"
                />
                {file && (
                  <p className="text-[13px] text-mint font-medium">
                    Attached: {file.name}
                  </p>
                )}
              </div>
            )}
            {formError && (
              <p role="alert" className="text-[13px] font-medium text-rose">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setActiveAssignmentId(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="electric" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit assignment"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <QuizModal
        open={quizAssignment !== null}
        onClose={() => setQuizAssignment(null)}
        assignment={quizAssignment}
        questions={
          quizAssignment ? quizQuestions[quizAssignment.id] ?? [] : []
        }
      />
    </AppShell>
  );
}

```


## `app/student/certificate/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { ProgressRing } from "@/components/data/Progress";
import { SegmentedControl } from "@/components/ui/Tabs";
import { CertificatePreview } from "@/components/domain/CertificateAndReceipt";
import { CertificateScroll } from "@/components/illustrations";

export default function StudentCertificatePage() {
  const {
    enrollments,
    submissions,
    certificates,
    assignments,
    scope,
    pushToast,
  } = useAppStore();

  const primaryEnrollment = [...enrollments].sort(
    (a, b) => b.progress_pct - a.progress_pct
  )[0];
  const courseId = primaryEnrollment?.course_id;

  const requiredAssignments = assignments.filter(
    (a) => a.course_id === courseId && a.required_for_certificate
  );
  const requiredSubs = submissions.filter(
    (s) =>
      s.student_id === scope.userId &&
      requiredAssignments.some((a) => a.id === s.assignment_id)
  );
  const requiredPassed = requiredSubs.filter(
    (s) =>
      s.status === "graded" &&
      s.score !== undefined &&
      s.score >=
        (requiredAssignments.find((a) => a.id === s.assignment_id)
          ?.pass_mark ?? Infinity)
  ).length;

  const lessonsLeft = primaryEnrollment
    ? Math.max(
        0,
        primaryEnrollment.lessons_total - primaryEnrollment.lessons_completed
      )
    : 0;
  const assignmentsLeft = Math.max(
    0,
    requiredAssignments.length - requiredPassed
  );
  const isUnlockedLive =
    Boolean(primaryEnrollment) && lessonsLeft === 0 && assignmentsLeft === 0;

  const livePct = isUnlockedLive
    ? 100
    : Math.min(96, Math.max(60, primaryEnrollment?.progress_pct ?? 60));

  const [viewMode, setViewMode] = useState<"live" | "sample">(
    isUnlockedLive ? "sample" : "live"
  );

  const sampleCert = certificates[0];
  const myCert = certificates.find((c) => c.student_id === scope.userId);

  const checklist = [
    {
      done: true,
      label: "Fee instalments verified",
    },
    {
      done: lessonsLeft === 0,
      label: `Lessons ${primaryEnrollment?.lessons_completed ?? 0}/${primaryEnrollment?.lessons_total ?? 0} completed`,
    },
    {
      done: assignmentsLeft === 0,
      label: `Required assignments passed ${requiredPassed}/${requiredAssignments.length}`,
    },
  ];

  return (
    <AppShell role="student" title="Certificate">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={viewMode}
          onChange={setViewMode}
          options={[
            {
              value: "live",
              label: `My Progress (${primaryEnrollment ? "enrolled course" : "no enrolment"})`,
            },
            { value: "sample", label: "Unlocked Preview (FGL-2026-0418)" },
          ]}
        />
      </div>

      {viewMode === "live" && !isUnlockedLive ? (
        <Widget>
          <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 items-center">
            <div className="flex flex-col items-center p-4">
              <ProgressRing
                value={livePct}
                size={136}
                strokeWidth={11}
                label="Certificate readiness"
                sublabel={
                  primaryEnrollment
                    ? `Progress ${primaryEnrollment.progress_pct}%`
                    : "Not enrolled"
                }
              />
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="font-display text-[22px] font-semibold text-ink">
                  Almost ready for graduation
                </h2>
                <p className="text-[15px] text-text mt-1">
                  {lessonsLeft} lessons and {assignmentsLeft} required
                  assignment{assignmentsLeft === 1 ? "" : "s"} left before
                  Forgeline issues your verified certificate.
                </p>
              </div>

              <div className="space-y-2.5">
                {checklist.map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-3 rounded-row px-4 py-3 text-[14px] font-semibold ${
                      item.done ? "bg-mint-bg text-ink" : "bg-butter-bg text-ink"
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2
                        size={18}
                        strokeWidth={2}
                        className="text-mint shrink-0"
                      />
                    ) : (
                      <Clock
                        size={18}
                        strokeWidth={2}
                        className="text-ink shrink-0"
                      />
                    )}
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Widget>
      ) : (
        <div className="space-y-4">
          <CertificatePreview
            certificate={
              isUnlockedLive && myCert
                ? myCert
                : isUnlockedLive
                ? {
                    ...sampleCert,
                    student_name: "Hamza Rauf",
                    certificate_code: "FGL-2026-0421",
                    issue_date: "11 Dec 2026",
                  }
                : sampleCert
            }
            onCopyLink={() =>
              pushToast("Verification link copied to clipboard.", "mint")
            }
          />
          <div className="flex items-center gap-4 rounded-panel bg-lilac-bg p-5">
            <CertificateScroll className="w-20 h-20 shrink-0" />
            <div>
              <h3 className="font-heading text-[17px] font-semibold text-ink">
                Public Employer Verification
              </h3>
              <p className="text-[14px] text-text mt-0.5">
                Anyone with your certificate ID can verify your batch, issue
                date, and standing at{" "}
                <strong className="text-electric">
                  /verify/{sampleCert.certificate_code}
                </strong>
                .
              </p>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

```


## `app/student/classes/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { listCourseLessonsForViewer } from "@/lib/api/lessons";
import { Widget } from "@/components/data/Widget";
import { Donut } from "@/components/data/Charts";
import {
  ClassHeroBanner,
  MiniCourseBanner,
} from "@/components/domain/CourseBanners";
import { LessonRow } from "@/components/domain/DashboardItems";
import { ChatThread } from "@/components/domain/MessagingWidgets";
import { Lesson } from "@/lib/types";

export default function StudentClassesPage() {
  const {
    enrollments,
    courses,
    lessonProgress,
    messages,
    profiles,
    currentProfile,
    sendMessage,
    searchQuery,
    scope,
  } = useAppStore();

  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({});

  const enrolledCourseIds = enrollments.map((e) => e.course_id);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        enrolledCourseIds.map(async (cid) => {
          const rows = await listCourseLessonsForViewer(scope, cid);
          return [cid, rows] as const;
        })
      );
      if (!cancelled) {
        setLessonsByCourse(Object.fromEntries(entries));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrolledCourseIds.join(","), scope.userId]);

  // Primary class = enrolment with the most progress (fallback: first).
  const primaryEnrollment = [...enrollments].sort(
    (a, b) => b.progress_pct - a.progress_pct
  )[0];
  const primaryCourse = courses.find(
    (c) => c.id === primaryEnrollment?.course_id
  );
  const primaryBatchId = primaryEnrollment?.batch_id;

  const courseLessons = primaryCourse
    ? lessonsByCourse[primaryCourse.id] ?? []
    : [];

  const visibleLessons = courseLessons.filter((l) =>
    searchQuery
      ? l.title.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const publishedLessons = visibleLessons.filter(
    (l) => l.status === "Published"
  );
  const completedCount = publishedLessons.filter((l) =>
    lessonProgress.some(
      (lp) => lp.lesson_id === l.id && lp.status === "completed"
    )
  ).length;

  const nextLesson =
    publishedLessons.find(
      (l) =>
        !lessonProgress.some(
          (lp) => lp.lesson_id === l.id && lp.status === "completed"
        )
    ) ?? publishedLessons[0];

  const batchMessages = messages.filter((m) => m.batch_id === primaryBatchId);

  const otherCourses = enrollments
    .map((e) => courses.find((c) => c.id === e.course_id))
    .filter(
      (c): c is NonNullable<typeof c> =>
        Boolean(c) && c?.id !== primaryCourse?.id
    )
    .slice(0, 3);
  const tints: Array<"lilac" | "ink" | "volt"> = ["lilac", "ink", "volt"];

  return (
    <AppShell
      role="student"
      title="My Classes"
      rightWidget={
        primaryBatchId ? (
          <ChatThread
            title="Batch group chat"
            subtitle="Live channel"
            messages={batchMessages}
            profiles={profiles}
            currentProfileId={currentProfile.id}
            compact
            unreadDividerCount={2}
            onSend={(body) =>
              sendMessage(primaryBatchId, body, { batch_id: primaryBatchId })
            }
          />
        ) : undefined
      }
    >
      {primaryCourse && primaryEnrollment ? (
        <>
          {/* Hero Class Banner */}
          <ClassHeroBanner
            title={primaryCourse.title}
            lessonsLabel={`${primaryEnrollment.lessons_completed}/${primaryEnrollment.lessons_total} lessons`}
            nextLabel={
              nextLesson
                ? `Next: Lesson ${nextLesson.lesson_number} · ${nextLesson.title}`
                : "Course complete — review notes"
            }
            playHref={
              nextLesson
                ? `/student/player/${nextLesson.id}`
                : "/student/certificate"
            }
          />

          {/* Continue lessons + Task progress donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-2">
            <Widget
              title="Continue lessons"
              countText={`${completedCount} completed`}
              actionLabel="Open player"
              actionHref={
                nextLesson
                  ? `/student/player/${nextLesson.id}`
                  : "/student/classes"
              }
              className="lg:col-span-8"
            >
              <div className="space-y-2.5">
                {visibleLessons.slice(0, 6).map((lesson) => {
                  const locked = lesson.status !== "Published";
                  if (locked) {
                    return (
                      <div
                        key={lesson.id}
                        aria-disabled="true"
                        className="flex items-center justify-between gap-4 rounded-row px-4 py-3.5 bg-surface border border-line opacity-70"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-9 h-9 rounded-pill bg-canvas text-muted text-[14px] font-bold inline-flex items-center justify-center shrink-0">
                            {lesson.lesson_number}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[15px] text-muted truncate">
                              {lesson.title}
                            </p>
                            <p className="text-[13px] text-muted">
                              {lesson.duration}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted shrink-0">
                          <Lock size={13} strokeWidth={2} />
                          Draft
                        </span>
                      </div>
                    );
                  }
                  const prog = lessonProgress.find(
                    (lp) => lp.lesson_id === lesson.id
                  );
                  const status = prog?.status ?? "upcoming";
                  return (
                    <LessonRow
                      key={lesson.id}
                      lessonNumber={lesson.lesson_number}
                      title={lesson.title}
                      duration={lesson.duration}
                      status={status}
                      metaLabel={lesson.due_label ?? "Upcoming"}
                      href={`/student/player/${lesson.id}`}
                    />
                  );
                })}
                {visibleLessons.length === 0 && (
                  <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                    {courseLessons.length === 0
                      ? "Lessons are still being prepared for this course."
                      : "No lessons match your search."}
                  </p>
                )}
              </div>
            </Widget>

            <div className="lg:col-span-4">
              <Donut
                title="Task progress"
                centerValue={`${primaryEnrollment.progress_pct}%`}
                centerLabel="On track"
                slices={[
                  {
                    name: "Completed",
                    value: primaryEnrollment.progress_pct,
                    color: "#2F5BFF",
                  },
                  {
                    name: "Remaining",
                    value: Math.max(
                      0,
                      100 - primaryEnrollment.progress_pct
                    ),
                    color: "#ECEDF1",
                  },
                ]}
              />
            </div>
          </div>

          {/* Other courses compact stacked mini-banners */}
          {otherCourses.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Other courses
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                {otherCourses.map((course, i) => {
                  const firstPublished = (
                    lessonsByCourse[course.id] ?? []
                  ).find((l) => l.status === "Published");
                  return (
                    <MiniCourseBanner
                      key={course.id}
                      course={course}
                      tint={tints[i % tints.length]}
                      href={
                        firstPublished
                          ? `/student/player/${firstPublished.id}`
                          : "/student/classes"
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <Widget title="My Classes">
          <p className="text-[15px] text-muted py-8 text-center">
            You are not enrolled in any course yet. Contact the academy office
            to join a batch.
          </p>
        </Widget>
      )}
    </AppShell>
  );
}

```


## `app/student/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import * as analyticsApi from "@/lib/api/analytics";
import { Widget } from "@/components/data/Widget";
import { BarChartWidget, CapsuleBarChart, CapsuleWeek } from "@/components/data/Charts";
import { StatusPill } from "@/components/ui/Badges";
import {
  AnnouncementCard,
  CourseRow,
  HourTimeline,
  TimelineBlock,
} from "@/components/domain/DashboardItems";
type PerfDatum = { label: string; score: number; isBest?: boolean };

const TODAY_TIMELINE: TimelineBlock[] = [
  {
    id: "tl-1",
    hour: "11:00",
    title: "Express Routing Lab Recording",
    timeRange: "11:00 – 12:00 · Completed",
    tone: "mint",
  },
  {
    id: "tl-2",
    hour: "14:00",
    title: "Assignment 01: Attendance API Due",
    timeRange: "14:00 – 15:00 · Web Dev — Batch 04",
    tone: "electric",
  },
  {
    id: "tl-3",
    hour: "16:00",
    title: "React Hooks Live Q&A Prep",
    timeRange: "16:00 – 17:00 · Live class at 7 PM",
    tone: "butter",
  },
];

export default function StudentDashboardPage() {
  const {
    enrollments,
    courses,
    lessons,
    announcements,
    currentProfile,
    announcementCardDismissed,
    dismissAnnouncementCard,
    searchQuery,
    scope,
  } = useAppStore();

  const [perfData, setPerfData] = useState<PerfDatum[]>([]);
  const [timeWeeks, setTimeWeeks] = useState<CapsuleWeek[]>([]);

  useEffect(() => {
    analyticsApi.getLessonPerformance().then(setPerfData).catch(() => {});
    analyticsApi.getTimeSpentWeeks().then(setTimeWeeks).catch(() => {});
  }, []);

  // Enrollments are already scoped to the signed-in student by the service.
  const studentEnrollments = enrollments.filter((e) => {
    if (!searchQuery) return true;
    const course = courses.find((c) => c.id === e.course_id);
    return course?.title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const firstName = currentProfile.full_name.split(" ")[0] || "there";

  const perfBars = perfData.map((d) => ({
    label: d.label,
    value: d.score,
    isBest: d.isBest,
  }));

  const unreadAnnouncements = announcements.filter((a) => !a.is_read).slice(0, 3);

  const getStartLessonHref = (courseId: string) => {
    const firstLesson = lessons.find((l) => l.course_id === courseId);
    return firstLesson
      ? `/student/player/${firstLesson.id}`
      : "/student/classes";
  };

  void scope;

  return (
    <AppShell
      role="student"
      title={`Let's pick up where you left off, ${firstName}`}
      rightWidget={
        <HourTimeline
          title="Today's activity · 11 December"
          blocks={TODAY_TIMELINE}
        />
      }
    >
      {/* Top charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarChartWidget
          title="Lesson performance"
          data={perfBars}
          footerText="8 lessons completed this week"
        />
        <CapsuleBarChart title="Time spent learning" weeks={timeWeeks} />
      </div>

      {/* Courses + Announcement Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <Widget
          title="Your courses"
          countText={`${studentEnrollments.length} results`}
          actionLabel="View all"
          actionHref="/student/classes"
          className={
            announcementCardDismissed ? "lg:col-span-12" : "lg:col-span-8"
          }
        >
          <div className="space-y-2.5">
            {studentEnrollments.length === 0 ? (
              <p className="rounded-row bg-canvas px-4 py-6 text-[15px] text-muted text-center">
                No enrolled courses match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              studentEnrollments.map((enr, idx) => {
                const course = courses.find((c) => c.id === enr.course_id);
                if (!course) return null;
                return (
                  <CourseRow
                    key={enr.id}
                    title={course.title}
                    lessonsCompleted={enr.lessons_completed}
                    lessonsTotal={enr.lessons_total}
                    progressPct={enr.progress_pct}
                    href={getStartLessonHref(course.id)}
                    selected={idx === 0}
                  />
                );
              })
            )}
          </div>
        </Widget>

        {!announcementCardDismissed && (
          <div className="lg:col-span-4">
            <AnnouncementCard
              tag="LIVE CLASS"
              title="React hooks Q&A today, 7:00 PM"
              ctaHref="/student/messages"
              ctaLabel="Join link"
              onDismiss={dismissAnnouncementCard}
            />
          </div>
        )}
      </div>

      {/* Announcements with unread badges */}
      <Widget
        title="Announcements"
        countText={`${unreadAnnouncements.length} unread`}
        actionLabel="Open inbox"
        actionHref="/student/messages"
      >
        {announcements.length === 0 ? (
          <p className="rounded-row bg-canvas px-4 py-6 text-[15px] text-muted text-center">
            No announcements for your batches yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {announcements.slice(0, 4).map((a) => (
              <Link
                key={a.id}
                href="/student/messages"
                className="flex items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3 hover:bg-electric-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] text-ink truncate">
                    {a.title}
                  </p>
                  <p className="text-[13px] text-muted">{a.created_at}</p>
                </div>
                {!a.is_read && (
                  <StatusPill tone="rose">New</StatusPill>
                )}
              </Link>
            ))}
          </div>
        )}
      </Widget>
    </AppShell>
  );
}

```


## `app/student/player/[lessonId]/page.tsx`

```tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Lock,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  getLessonForStudent,
  listCourseLessonsForViewer,
} from "@/lib/api/lessons";
import { parseVideoUrl } from "@/lib/validation/common";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";
import { HourTimeline } from "@/components/domain/DashboardItems";
import { ProgressBar } from "@/components/data/Progress";
import { Lesson, Module } from "@/lib/types";

export default function StudentPlayerPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const {
    modules,
    courses,
    enrollments,
    lessonProgress,
    markLessonComplete,
    pushToast,
    scope,
  } = useAppStore();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonState, setLessonState] = useState<"loading" | "locked" | "ready">(
    "loading"
  );
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLessonState("loading");
    (async () => {
      const found = await getLessonForStudent(scope, params.lessonId);
      if (cancelled) return;
      if (!found) {
        setLesson(null);
        setLessonState("locked");
        return;
      }
      setLesson(found);
      setLessonState("ready");
      const all = await listCourseLessonsForViewer(scope, found.course_id);
      if (!cancelled) setCourseLessons(all);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.lessonId, scope.userId]);

  const currentCourse = lesson
    ? courses.find((c) => c.id === lesson.course_id)
    : undefined;
  const courseModules: Module[] = modules
    .filter((m) => m.course_id === lesson?.course_id)
    .sort((a, b) => a.order_index - b.order_index);

  const enrollment = lesson
    ? enrollments.find(
        (e) => e.course_id === lesson.course_id && e.student_id === scope.userId
      )
    : undefined;

  // Only Published lessons are playable; drafts render locked in the list.
  const playableLessons = useMemo(
    () => courseLessons.filter((l) => l.status === "Published"),
    [courseLessons]
  );
  const currentIdx = playableLessons.findIndex((l) => l.id === lesson?.id);
  const prevLesson =
    currentIdx > 0 ? playableLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < playableLessons.length - 1
      ? playableLessons[currentIdx + 1]
      : null;

  const isCompleted = lessonProgress.some(
    (lp) => lp.lesson_id === lesson?.id && lp.status === "completed"
  );

  const [activeTab, setActiveTab] = useState("overview");
  const [notesByLesson, setNotesByLesson] = useState<Record<string, string>>({});
  const [openMods, setOpenMods] = useState<string[]>([]);

  useEffect(() => {
    if (courseModules.length && openMods.length === 0) {
      setOpenMods(courseModules.map((m) => m.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseModules.length]);

  const toggleMod = (id: string) => {
    setOpenMods((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const embed = lesson?.video_url ? parseVideoUrl(lesson.video_url) : null;

  const mediaPanel = () => {
    if (!lesson) return null;
    if (lesson.type !== "Video") {
      return (
        <div className="relative aspect-video rounded-panel bg-ink text-white overflow-hidden flex flex-col p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-pill bg-graphite px-3 py-1 text-[12px] font-semibold text-white/90">
              Lesson {lesson.lesson_number} · {lesson.type}
            </span>
            <span className="rounded-pill bg-volt text-ink px-3 py-1 text-[12px] font-bold">
              {lesson.duration}
            </span>
          </div>
          <div className="flex-1 flex items-start overflow-y-auto py-6">
            <div className="w-full">
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-volt mb-3">
                {lesson.type === "Code" ? "Code walkthrough" : "Reading notes"}
              </p>
              <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed text-white/90 max-w-[70ch]">
                {lesson.overview || "No content written for this lesson yet."}
              </pre>
            </div>
          </div>
        </div>
      );
    }
    if (lesson.video_source === "file" && lesson.video_url) {
      return (
        <div className="relative aspect-video rounded-panel bg-ink overflow-hidden">
          <video
            controls
            src={lesson.video_url}
            className="w-full h-full"
            preload="metadata"
          />
        </div>
      );
    }
    if (lesson.video_source === "url" && embed) {
      return (
        <div className="relative aspect-video rounded-panel bg-ink overflow-hidden">
          <iframe
            src={embed.embedUrl}
            title={`${lesson.title} video`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    return (
      <div className="relative aspect-video rounded-panel bg-ink text-white overflow-hidden flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Lock size={28} strokeWidth={1.5} className="text-white/60" />
        <p className="text-[15px] text-white/80 font-medium max-w-[40ch]">
          {lesson.video_source === "url" && lesson.video_url
            ? "This video link is not a valid YouTube or Vimeo URL."
            : "No video attached to this lesson yet."}
        </p>
      </div>
    );
  };

  if (lessonState === "loading") {
    return (
      <AppShell role="student" title="Course player">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8">
            <div className="aspect-video rounded-panel bg-surface animate-pulse" />
            <div className="mt-4 h-40 rounded-widget bg-surface animate-pulse" />
          </div>
          <div className="lg:col-span-4 h-64 rounded-widget bg-surface animate-pulse" />
        </div>
      </AppShell>
    );
  }

  if (lessonState === "locked" || !lesson) {
    return (
      <AppShell role="student" title="Locked lesson">
        <Widget title="Lesson unavailable">
          <div className="flex flex-col items-center text-center gap-4 py-10">
            <span className="w-14 h-14 rounded-pill bg-rose-bg text-rose inline-flex items-center justify-center">
              <Lock size={24} strokeWidth={1.75} />
            </span>
            <div className="space-y-1.5">
              <h2 className="font-heading text-[20px] font-semibold text-ink">
                This lesson is locked
              </h2>
              <p className="text-[15px] text-muted max-w-[46ch]">
                It is either still in draft or belongs to a course you are not
                enrolled in. Check your enrolments or contact your instructor.
              </p>
            </div>
            <Link href="/student/classes">
              <Button variant="electric">Back to my classes</Button>
            </Link>
          </div>
        </Widget>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="student"
      title={currentCourse?.title ?? "Course player"}
      rightWidget={
        <HourTimeline
          title="Session checkpoints"
          blocks={[
            {
              id: "cp-1",
              hour: "11:00",
              title: `Lesson ${lesson.lesson_number}: ${lesson.title}`,
              timeRange: lesson.duration,
              tone: isCompleted ? "mint" : "electric",
            },
            {
              id: "cp-2",
              hour: "14:00",
              title: "Download attached lab starter",
              timeRange: `${lesson.resources.length} files`,
              tone: "butter",
            },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Video & Tabs Column */}
        <div className="lg:col-span-8 space-y-4">
          {mediaPanel()}

          {/* Lesson Title + Progress + Actions */}
          <Widget>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-muted uppercase tracking-[0.06em]">
                  {courseModules.find((m) => m.id === lesson.module_id)?.title ??
                    "Module"}
                </p>
                <h2 className="font-heading text-[22px] font-semibold text-ink mt-1">
                  {lesson.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant={isCompleted ? "outline" : "volt"}
                  size="sm"
                  onClick={() => markLessonComplete(lesson.id)}
                >
                  <Check size={16} strokeWidth={2} />
                  {isCompleted ? "Completed" : "Mark as complete"}
                </Button>
                {prevLesson && (
                  <Link
                    href={`/student/player/${prevLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-canvas text-ink px-4 h-9 text-[14px] font-semibold hover:bg-electric-50"
                  >
                    <ArrowLeft size={15} strokeWidth={1.75} />
                    <span className="hidden sm:inline">Previous</span>
                  </Link>
                )}
                {nextLesson && (
                  <Link
                    href={`/student/player/${nextLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-electric text-white px-4 h-9 text-[14px] font-semibold hover:opacity-95 active:scale-[0.97]"
                  >
                    <span>Next lesson</span>
                    <ArrowRight size={15} strokeWidth={1.75} />
                  </Link>
                )}
              </div>
            </div>

            {/* Overall progress */}
            {enrollment && (
              <div className="mt-4 flex items-center gap-3">
                <div className="flex-1">
                  <ProgressBar
                    value={enrollment.progress_pct}
                    height="h-2.5"
                    aria-label={`Course progress ${enrollment.progress_pct} percent`}
                  />
                </div>
                <span className="text-[13px] font-semibold text-muted whitespace-nowrap">
                  {enrollment.lessons_completed}/{enrollment.lessons_total} lessons ·{" "}
                  {enrollment.progress_pct}%
                </span>
              </div>
            )}

            <div className="mt-5">
              <Tabs
                value={activeTab}
                onChange={setActiveTab}
                items={[
                  { id: "overview", label: "Overview" },
                  {
                    id: "resources",
                    label: "Resources",
                    badge: lesson.resources.length,
                  },
                  { id: "notes", label: "Notes" },
                ]}
              />

              <div className="mt-4">
                {activeTab === "overview" && (
                  <p className="text-[16px] text-text leading-relaxed max-w-[65ch]">
                    {lesson.overview}
                  </p>
                )}

                {activeTab === "resources" && (
                  <div className="flex flex-wrap gap-3">
                    {lesson.resources.length === 0 ? (
                      <p className="text-[15px] text-muted">
                        No downloadable files attached to this lesson.
                      </p>
                    ) : (
                      lesson.resources.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() =>
                            pushToast(
                              `Downloading ${res.label} (${res.file_type})`,
                              "electric"
                            )
                          }
                          className="inline-flex items-center gap-2.5 rounded-pill bg-canvas border border-line px-4 py-2 text-[14px] font-semibold text-ink hover:border-electric hover:text-electric transition-colors"
                        >
                          <Download size={15} strokeWidth={1.75} />
                          <span>{res.label}</span>
                          <StatusPill tone="electric">{res.file_type}</StatusPill>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {activeTab === "notes" && (
                  <div className="space-y-3">
                    <Textarea
                      label="Personal study notes"
                      value={notesByLesson[lesson.id] ?? ""}
                      onChange={(e) =>
                        setNotesByLesson((prev) => ({
                          ...prev,
                          [lesson.id]: e.target.value,
                        }))
                      }
                      placeholder="Write timestamps, code snippets, or questions for the 7 PM Q&A..."
                    />
                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() =>
                        pushToast("Study notes saved for this lesson.", "mint")
                      }
                    >
                      Save notes
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Widget>
        </div>

        {/* Right Module Accordion */}
        <Widget title="Course modules" className="lg:col-span-4">
          <div className="space-y-3">
            {courseModules.map((mod) => {
              const isOpen = openMods.includes(mod.id);
              const modLessons = courseLessons.filter(
                (l) => l.module_id === mod.id
              );
              return (
                <div key={mod.id} className="rounded-row bg-canvas p-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleMod(mod.id)}
                    className="w-full flex items-center justify-between gap-2 text-left text-[14px] font-semibold text-ink"
                  >
                    <span className="truncate">{mod.title}</span>
                    {isOpen ? (
                      <ChevronDown size={16} strokeWidth={1.75} />
                    ) : (
                      <ChevronRight size={16} strokeWidth={1.75} />
                    )}
                  </button>

                  {isOpen && (
                    <div className="mt-2.5 space-y-1.5">
                      {modLessons.map((les) => {
                        const locked = les.status !== "Published";
                        const active = les.id === lesson.id;
                        const done = lessonProgress.some(
                          (lp) =>
                            lp.lesson_id === les.id && lp.status === "completed"
                        );
                        const row = (
                          <>
                            <span className="truncate">
                              {les.lesson_number}. {les.title}
                            </span>
                            {locked ? (
                              <Lock size={13} strokeWidth={2} className="shrink-0 text-muted" />
                            ) : (
                              done && (
                                <span className="w-5 h-5 rounded-pill bg-mint text-white inline-flex items-center justify-center shrink-0">
                                  <Check size={12} strokeWidth={2.5} />
                                </span>
                              )
                            )}
                          </>
                        );
                        const cls = `w-full flex items-center justify-between gap-2 rounded-row px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-electric-50 text-electric font-semibold"
                            : locked
                            ? "bg-surface text-muted cursor-not-allowed"
                            : "bg-surface text-text hover:bg-electric-50/50"
                        }`;
                        return locked ? (
                          <div
                            key={les.id}
                            aria-disabled="true"
                            title="Locked — lesson is in draft"
                            className={cls}
                          >
                            {row}
                          </div>
                        ) : (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() =>
                              router.push(`/student/player/${les.id}`)
                            }
                            className={cls}
                          >
                            {row}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Widget>
      </div>
    </AppShell>
  );
}

```


## `app/student/settings/page.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  changePasswordSchema,
  profileUpdateSchema,
} from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";

export default function StudentSettingsPage() {
  const { currentProfile, updateProfile, pushToast } = useAppStore();

  const [profile, setProfile] = useState({
    full_name: currentProfile.full_name,
    phone: currentProfile.phone,
    city: currentProfile.city,
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSaving, setProfileSaving] = useState(false);

  const [pw, setPw] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSaving, setPwSaving] = useState(false);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (profileSaving) return;
    const parsed = profileUpdateSchema.safeParse(profile);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setProfileErrors(errs);
      return;
    }
    setProfileErrors({});
    setProfileSaving(true);
    updateProfile(parsed.data);
    setTimeout(() => setProfileSaving(false), 500);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwSaving) return;
    const parsed = changePasswordSchema.safeParse(pw);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setPwErrors(errs);
      return;
    }
    setPwErrors({});
    setPwSaving(true);
    // Mock auth: validation only until the backend lands.
    setTimeout(() => {
      setPwSaving(false);
      setPw({ current_password: "", new_password: "", confirm_password: "" });
      pushToast("Password updated (demo — not stored).", "mint");
    }, 600);
  };

  return (
    <AppShell role="student" title="Profile & Settings">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Profile card */}
        <Widget title="Profile" className="lg:col-span-5">
          <div className="flex items-center gap-4 pb-5 border-b border-line">
            <span
              className="w-16 h-16 rounded-pill text-white text-[20px] font-bold inline-flex items-center justify-center"
              style={{ backgroundColor: currentProfile.avatar_color }}
              aria-hidden="true"
            >
              {currentProfile.avatar_initials}
            </span>
            <div>
              <h2 className="font-heading text-[20px] font-semibold text-ink">
                {currentProfile.full_name}
              </h2>
              <p className="text-[14px] text-muted">
                {currentProfile.email}
              </p>
              <div className="pt-1.5">
                <StatusPill tone="electric">
                  {currentProfile.role}
                </StatusPill>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="pt-5 space-y-4">
            <Input
              label="Full name"
              value={profile.full_name}
              onChange={(e) =>
                setProfile({ ...profile, full_name: e.target.value })
              }
              error={profileErrors.full_name}
            />
            <Input
              label="Phone"
              type="tel"
              value={profile.phone}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
              placeholder="0300 4189201"
              error={profileErrors.phone}
            />
            <Input
              label="City"
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
            />
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <User size={14} strokeWidth={1.75} />
              <span>Avatar initials update automatically from your name.</span>
            </div>
            <Button type="submit" variant="electric" disabled={profileSaving}>
              {profileSaving ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </Widget>

        {/* Password card */}
        <Widget title="Change password" className="lg:col-span-7">
          <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={pw.current_password}
              onChange={(e) =>
                setPw({ ...pw, current_password: e.target.value })
              }
              error={pwErrors.current_password}
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={pw.new_password}
              onChange={(e) =>
                setPw({ ...pw, new_password: e.target.value })
              }
              error={pwErrors.new_password}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={pw.confirm_password}
              onChange={(e) =>
                setPw({ ...pw, confirm_password: e.target.value })
              }
              error={pwErrors.confirm_password}
            />
            <p className="text-[13px] text-muted">
              Demo mode: the form validates input but does not store a real
              password yet.
            </p>
            <Button type="submit" variant="volt" disabled={pwSaving}>
              {pwSaving ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Widget>
      </div>
    </AppShell>
  );
}

```


## `app/unauthorized/page.tsx`

```tsx
"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import { Button } from "@/components/ui/Button";

export default function UnauthorizedPage() {
  return (
    <LandingFrame>
      <LandingNav />
      <main className="rounded-panel bg-lilac-bg p-8 sm:p-12 flex flex-col items-center text-center gap-5">
        <span className="w-14 h-14 rounded-pill bg-rose-bg text-rose inline-flex items-center justify-center">
          <ShieldAlert size={26} strokeWidth={1.75} />
        </span>
        <div className="space-y-2">
          <h1 className="font-display font-semibold text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink">
            You don&apos;t have access to this area
          </h1>
          <p className="text-[16px] text-text max-w-[46ch]">
            This page is restricted to a different portal role. Sign in with the
            matching account or head back to your dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/login">
            <Button variant="electric">Switch account</Button>
          </Link>
          <Link href="/">
            <Button variant="outline">Back to academy home</Button>
          </Link>
        </div>
      </main>
    </LandingFrame>
  );
}

```


## `app/verify/[id]/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { verifyCertificate } from "@/lib/api/certificates";
import { Certificate } from "@/lib/types";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import {
  CertificatePreview,
  VerifyForm,
} from "@/components/domain/CertificateAndReceipt";

type LookupState = "loading" | "invalid" | "notfound" | "found";

export default function VerifyCertificatePage() {
  const params = useParams<{ id: string }>();
  const code = decodeURIComponent(params.id ?? "");
  const [state, setState] = useState<LookupState>("loading");
  const [cert, setCert] = useState<Certificate | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cleaned = code.trim().toUpperCase();
      if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) {
        if (!cancelled) setState("invalid");
        return;
      }
      const found = await verifyCertificate(cleaned).catch(() => null);
      if (cancelled) return;
      if (found) {
        setCert(found);
        setState("found");
      } else {
        setState("notfound");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <LandingFrame>
      <LandingNav />

      <main className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline mb-3"
            >
              <ArrowLeft size={16} strokeWidth={1.75} />
              <span>Back to Forgeline Academy</span>
            </Link>
            <h1 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
              Certificate Verification
            </h1>
            <p className="text-[16px] text-text mt-1">
              Public lookup for Forgeline Academy graduate credentials.
            </p>
          </div>
        </div>

        <VerifyForm initialCode={code} />

        {state === "loading" && (
          <div className="rounded-widget bg-surface border border-line p-6 animate-pulse h-40" />
        )}

        {state === "invalid" && (
          <div className="rounded-widget bg-rose-bg p-5 flex items-start gap-3">
            <ShieldAlert
              size={22}
              strokeWidth={1.75}
              className="text-rose shrink-0 mt-0.5"
            />
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Invalid certificate format
              </h2>
              <p className="text-[15px] text-text mt-1">
                Certificate IDs look like FGL-2026-0418. Check the ID printed
                on the certificate and try again.
              </p>
            </div>
          </div>
        )}

        {state === "notfound" && (
          <div className="rounded-widget bg-rose-bg p-5 flex items-start gap-3">
            <ShieldAlert
              size={22}
              strokeWidth={1.75}
              className="text-rose shrink-0 mt-0.5"
            />
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Certificate not found
              </h2>
              <p className="text-[15px] text-text mt-1">
                No certificate matches &ldquo;{code.toUpperCase()}&rdquo;. It
                may be mistyped or still being issued — contact the Johar Town
                admissions desk.
              </p>
            </div>
          </div>
        )}

        {state === "found" && cert && (
          <div className="pt-2">
            <CertificatePreview certificate={cert} />
          </div>
        )}
      </main>
    </LandingFrame>
  );
}

```


## `components/data/Progress.tsx`

```tsx
"use client";

import React from "react";
import { motion } from "framer-motion";

export function ProgressRing({
  value,
  size = 76,
  strokeWidth = 7,
  label,
  sublabel,
  tone = "electric",
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  tone?: "electric" | "mint" | "ink";
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === "mint" ? "#1F9D55" : tone === "ink" ? "#0E0E10" : "#2F5BFF";

  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E8EEFF"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </svg>
        <span
          className={`absolute font-display font-semibold text-ink ${
            size >= 90 ? "text-[18px]" : "text-[14px]"
          }`}
        >
          {clamped}%
        </span>
      </div>
      {label && (
        <span className="text-[14px] font-semibold text-ink leading-tight">
          {label}
        </span>
      )}
      {sublabel && (
        <span className="text-[12px] text-muted leading-tight">{sublabel}</span>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "electric",
  trackTone = "electric-50",
  height = "h-2",
  ariaLabel,
}: {
  value: number;
  tone?: "electric" | "mint" | "volt" | "rose";
  trackTone?: "electric-50" | "canvas";
  height?: string;
  ariaLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillCls =
    tone === "mint"
      ? "bg-mint"
      : tone === "volt"
      ? "bg-volt"
      : tone === "rose"
      ? "bg-rose"
      : "bg-electric";
  const trackCls = trackTone === "canvas" ? "bg-canvas" : "bg-electric-50";

  return (
    <div
      className={`w-full rounded-pill overflow-hidden ${trackCls} ${height}`}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`h-full rounded-pill ${fillCls}`}
        initial={{ width: "0%" }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}

```


## `components/domain/AssignmentBuilderModal.tsx`

```tsx
"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Overlays";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Chip } from "@/components/ui/Badges";
import { useAppStore } from "@/lib/store";
import { assignmentSchema, AssignmentFormInput } from "@/lib/validation/lessons";
import { Course, Module, QuizQuestion } from "@/lib/types";

type QuizDraft = {
  question: string;
  options: string[];
  correct_index: number;
  marks: string;
};

const emptyQuiz: QuizDraft = {
  question: "",
  options: ["", "", "", ""],
  correct_index: 0,
  marks: "1",
};

export function AssignmentBuilderModal({
  open,
  onClose,
  courses,
  modules,
}: {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  modules: Module[];
}) {
  const { createAssignment, pushToast } = useAppStore();

  const [kind, setKind] = useState<"assignment" | "quiz">("assignment");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [moduleId, setModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxMarks, setMaxMarks] = useState("10");
  const [passMark, setPassMark] = useState("5");
  const [required, setRequired] = useState(false);
  const [submissionType, setSubmissionType] = useState<"file" | "github" | "both">("both");
  const [timeLimit, setTimeLimit] = useState("");
  const [questions, setQuestions] = useState<QuizDraft[]>([{ ...emptyQuiz }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const courseModules = useMemo(
    () => modules.filter((m) => m.course_id === courseId),
    [modules, courseId]
  );

  React.useEffect(() => {
    if (open) {
      setCourseId(courses[0]?.id ?? "");
      setModuleId("");
      setKind("assignment");
      setTitle("");
      setInstructions("");
      setDeadline("");
      setMaxMarks("10");
      setPassMark("5");
      setRequired(false);
      setSubmissionType("both");
      setTimeLimit("");
      setQuestions([{ ...emptyQuiz }]);
      setErrors({});
    }
  }, [open, courses]);

  React.useEffect(() => {
    if (!moduleId && courseModules.length) setModuleId(courseModules[0].id);
  }, [courseModules, moduleId]);

  const setQ = (idx: number, patch: Partial<QuizDraft>) =>
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      kind,
      course_id: courseId,
      module_id: moduleId,
      title,
      instructions,
      deadline,
      max_marks: maxMarks,
      pass_mark: passMark,
      required_for_certificate: required,
      submission_type: submissionType,
      time_limit_minutes: timeLimit ? Number(timeLimit) : undefined,
      questions:
        kind === "quiz"
          ? questions.map((q) => ({
              question: q.question,
              options: q.options,
              correct_index: q.correct_index,
              marks: Number(q.marks) || 1,
            }))
          : undefined,
    };

    const parsed = assignmentSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    createAssignment(parsed.data as AssignmentFormInput);
    setTimeout(() => {
      setSubmitting(false);
      onClose();
    }, 500);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === "quiz" ? "New quiz" : "New assignment"}
      subtitle="Published to the selected batch straight away"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type switch */}
        <div className="flex gap-2">
          <Chip active={kind === "assignment"} onClick={() => setKind("assignment")}>
            Assignment
          </Chip>
          <Chip active={kind === "quiz"} onClick={() => setKind("quiz")}>
            Quiz
          </Chip>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Course"
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setModuleId("");
            }}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
            error={errors.course_id}
          />
          <Select
            label="Module"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            options={courseModules.map((m) => ({
              value: m.id,
              label: m.title,
            }))}
            error={errors.module_id}
          />
        </div>

        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "quiz" ? "e.g. Module 2 checkpoint quiz" : "e.g. Build a responsive navbar"}
          error={errors.title}
        />

        <div>
          <label
            htmlFor="asg-instructions"
            className="block text-[13px] font-semibold text-text mb-1.5"
          >
            Instructions
          </label>
          <textarea
            id="asg-instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={4}
            placeholder="What students must do, which files to submit, and how it is graded..."
            aria-invalid={Boolean(errors.instructions)}
            aria-describedby={errors.instructions ? "asg-instructions-error" : undefined}
            className="w-full rounded-row border border-line bg-surface px-3.5 py-2.5 text-[16px] text-ink placeholder:text-muted focus:outline-none focus:border-electric focus:ring-2 focus:ring-electric/20"
          />
          {errors.instructions && (
            <p id="asg-instructions-error" className="mt-1 text-[13px] text-rose font-medium">
              {errors.instructions}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Deadline"
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            error={errors.deadline}
          />
          <Input
            label="Max marks"
            type="number"
            min={1}
            value={maxMarks}
            onChange={(e) => setMaxMarks(e.target.value)}
            error={errors.max_marks}
          />
          <Input
            label="Pass mark"
            type="number"
            min={0}
            value={passMark}
            onChange={(e) => setPassMark(e.target.value)}
            error={errors.pass_mark}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Submission type"
            value={submissionType}
            onChange={(e) =>
              setSubmissionType(e.target.value as typeof submissionType)
            }
            options={[
              { value: "file", label: "File upload" },
              { value: "github", label: "GitHub link" },
              { value: "both", label: "File or GitHub link" },
            ]}
          />
          {kind === "quiz" && (
            <Input
              label="Time limit (minutes, optional)"
              type="number"
              min={1}
              max={600}
              value={timeLimit}
              onChange={(e) => setTimeLimit(e.target.value)}
              placeholder="e.g. 20"
              error={errors.time_limit_minutes}
            />
          )}
        </div>

        <label className="flex items-center gap-2.5 text-[15px] font-medium text-text cursor-pointer select-none">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2F5BFF]"
          />
          Required for certificate
        </label>

        {kind === "quiz" && (
          <div className="space-y-3 rounded-widget bg-canvas p-4">
            <div className="flex items-center justify-between">
              <p className="font-heading text-[15px] font-semibold text-ink">
                MCQ questions
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((qs) => [...qs, { ...emptyQuiz }])}
              >
                <Plus size={15} strokeWidth={2} />
                Add question
              </Button>
            </div>
            {questions.map((q, qi) => (
              <div key={qi} className="rounded-row bg-surface p-3.5 space-y-2.5 border border-line">
                <div className="flex items-start justify-between gap-2">
                  <Input
                    label={`Question ${qi + 1}`}
                    value={q.question}
                    onChange={(e) => setQ(qi, { question: e.target.value })}
                    placeholder="Type the question..."
                  />
                  <button
                    type="button"
                    aria-label={`Remove question ${qi + 1}`}
                    onClick={() =>
                      setQuestions((qs) => qs.filter((_, i) => i !== qi))
                    }
                    className="mt-6 w-8 h-8 rounded-pill text-rose hover:bg-rose-bg inline-flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={15} strokeWidth={1.75} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={q.correct_index === oi}
                        onChange={() => setQ(qi, { correct_index: oi })}
                        aria-label={`Question ${qi + 1} option ${oi + 1} is correct`}
                        className="w-4 h-4 accent-[#1F9D55]"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...q.options];
                          next[oi] = e.target.value;
                          setQ(qi, { options: next });
                        }}
                        placeholder={`Option ${oi + 1}`}
                        aria-label={`Question ${qi + 1} option ${oi + 1}`}
                        className="flex-1 rounded-row border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-electric"
                      />
                    </div>
                  ))}
                </div>
                <Input
                  label="Marks for this question"
                  type="number"
                  min={1}
                  max={100}
                  value={q.marks}
                  onChange={(e) => setQ(qi, { marks: e.target.value })}
                />
              </div>
            ))}
            {errors.questions && (
              <p className="text-[13px] text-rose font-medium">{errors.questions}</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="electric" disabled={submitting}>
            {submitting ? "Publishing…" : kind === "quiz" ? "Publish quiz" : "Publish assignment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

```


## `components/domain/CertificateAndReceipt.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  Batch,
  Certificate,
  Payment,
  Profile,
} from "@/lib/types";
import {
  listPublicCertificateCodes,
  verifyCertificate,
} from "@/lib/api/certificates";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";
import { CertificateScroll } from "@/components/illustrations";
import { formatPKR } from "@/lib/utils";

export function VerifyForm({
  initialCode = "",
  compact = false,
  leftHeader,
}: {
  initialCode?: string;
  compact?: boolean;
  leftHeader?: React.ReactNode;
}) {
  const [query, setQuery] = useState(initialCode);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Certificate | null>(null);
  const [sampleCodes, setSampleCodes] = useState<string[]>([]);

  useEffect(() => {
    listPublicCertificateCodes().then(setSampleCodes).catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    handleLookup(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const handleLookup = async (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) {
      setError("Enter a certificate ID such as FGL-2026-0418.");
      setChecked(false);
      setResult(null);
      return;
    }
    if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) {
      setError("Format must match FGL-YYYY-NNNN (e.g. FGL-2026-0418).");
      setChecked(false);
      setResult(null);
      return;
    }
    setError("");
    setLoading(true);
    const found = await verifyCertificate(cleaned).catch(() => null);
    setLoading(false);
    setResult(found);
    setChecked(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleLookup(query);
  };

  const handleCopy = () => {
    if (!result) return;
    const url = `${window.location.origin}/verify/${result.certificate_code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left 7 columns: title, input, sample IDs */}
      <div className="lg:col-span-7 space-y-5">
        {leftHeader}

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-start sm:items-end gap-3"
        >
          <div className="flex-1 w-full">
            <Input
              label="Certificate ID"
              hideLabel={compact}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter certificate ID (e.g. FGL-2026-0418)"
              error={error}
            />
          </div>
          <Button
            type="submit"
            variant="ink"
            size="md"
            className="w-full sm:w-auto shrink-0"
            disabled={loading}
          >
            <Search size={17} strokeWidth={1.75} />
            {loading ? "Checking…" : "Verify ID"}
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[14px] text-text">
          <span className="font-medium text-muted">Sample IDs:</span>
          {sampleCodes.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setQuery(code);
                setError("");
                void handleLookup(code);
              }}
              className="rounded-pill bg-surface border border-line px-3.5 py-1.5 text-[14px] font-semibold text-ink hover:border-electric hover:text-electric transition-colors"
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Right 5 columns: 200px 3D certificate scroll + live Verified preview card */}
      <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-4">
        <div className="w-full rounded-panel bg-surface p-6 border border-line relative overflow-visible">
          <div className="flex justify-center -mt-12 mb-3 pointer-events-none">
            <CertificateScroll className="w-[200px] h-[200px]" />
          </div>

          {checked && !result ? (
            <div className="rounded-row bg-rose-bg p-4 flex items-start gap-3 text-ink">
              <ShieldAlert
                size={20}
                strokeWidth={1.75}
                className="text-rose shrink-0 mt-0.5"
              />
              <div>
                <p className="font-semibold text-[16px]">
                  No certificate found for &ldquo;{query.trim().toUpperCase()}
                  &rdquo;
                </p>
                <p className="text-[14px] text-text mt-1">
                  Double-check the printed ID or contact the Johar Town
                  admissions desk.
                </p>
              </div>
            </div>
          ) : result ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-volt px-3.5 py-1 text-[14px] font-bold text-ink">
                  <CheckCircle2 size={15} strokeWidth={2} />
                  Verified
                </span>
                <span className="text-[14px] font-semibold text-muted">
                  Live lookup
                </span>
              </div>

              <h3 className="font-display text-[20px] font-bold text-ink">
                {result.student_name}
              </h3>
              <p className="text-[16px] text-text">
                <strong className="text-ink">{result.course_title}</strong> ·{" "}
                {result.batch_name}
              </p>
              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
                <span>ID: {result.certificate_code}</span>
                <span>Issued {result.issue_date}</span>
              </div>
              <div className="flex gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  <Copy size={14} strokeWidth={1.75} />
                  Copy link
                </Button>
                <Button
                  variant="electric"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `/verify/${result.certificate_code}`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                >
                  <Download size={14} strokeWidth={1.75} />
                  Open public page
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-[14px] text-muted text-center py-4">
              Enter a certificate ID to run a live lookup.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function CertificatePreview({
  certificate,
  onCopyLink,
}: {
  certificate: Certificate;
  onCopyLink?: (url: string) => void;
}) {
  const handleCopy = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/verify/${certificate.certificate_code}`
        : `/verify/${certificate.certificate_code}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    onCopyLink?.(url);
  };

  return (
    <div className="rounded-panel bg-surface border-4 border-electric p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-line">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-[8px] bg-electric inline-block" />
          <span className="font-display text-[18px] font-bold text-ink">
            Forgeline Academy
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-volt text-ink px-3.5 py-1 text-[13px] font-bold">
          <CheckCircle2 size={15} strokeWidth={2} />
          Verified · {certificate.certificate_code}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center py-8">
        <div>
          <p className="text-[13px] uppercase tracking-[0.06em] font-semibold text-muted mb-2">
            Certificate of Completion
          </p>
          <h3 className="font-display text-[clamp(1.5rem,2.6vw,2.25rem)] font-bold text-ink leading-tight">
            {certificate.student_name}
          </h3>
          <p className="text-[16px] text-text mt-3">
            Has completed all required modules, graded studio projects, and
            live assessments for{" "}
            <strong className="text-ink">{certificate.course_title}</strong>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-line">
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Batch
              </div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">
                {certificate.batch_name}
              </div>
            </div>
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Issue date
              </div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">
                {certificate.issue_date}
              </div>
            </div>
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Standing
              </div>
              <div className="text-[14px] font-semibold text-electric mt-0.5">
                {certificate.grade}
              </div>
            </div>
          </div>
        </div>

        {/* Crisp SVG QR + Seal Slot */}
        <div className="flex flex-col items-center gap-2 rounded-widget bg-canvas p-4 border border-line shrink-0">
          <svg
            width="92"
            height="92"
            viewBox="0 0 92 92"
            fill="none"
            aria-label={`QR verification code for ${certificate.certificate_code}`}
          >
            <rect width="92" height="92" rx="10" fill="#FFFFFF" />
            <rect x="10" y="10" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="17" y="17" width="8" height="8" fill="#2F5BFF" />
            <rect x="60" y="10" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="67" y="17" width="8" height="8" fill="#0E0E10" />
            <rect x="10" y="60" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="17" y="67" width="8" height="8" fill="#0E0E10" />
            <rect x="40" y="14" width="10" height="10" fill="#0E0E10" />
            <rect x="40" y="34" width="12" height="12" fill="#2F5BFF" />
            <rect x="58" y="42" width="10" height="10" fill="#0E0E10" />
            <rect x="40" y="56" width="14" height="10" fill="#0E0E10" />
            <rect x="64" y="62" width="16" height="16" fill="#FFE11A" />
          </svg>
          <span className="text-[11px] font-mono font-bold text-ink">
            {certificate.certificate_code}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-line no-print">
        <div className="text-[14px] text-muted">
          Lead Instructor:{" "}
          <strong className="text-ink">{certificate.instructor_name}</strong> ·
          Johar Town Campus, Lahore
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
          >
            <Copy size={15} strokeWidth={1.75} />
            Copy verify link
          </Button>
          <Button
            variant="electric"
            size="sm"
            onClick={() => window.print()}
          >
            <Download size={15} strokeWidth={1.75} />
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ReceiptView({
  payment,
  student,
  batch,
}: {
  payment: Payment;
  student: Profile;
  batch?: Batch;
}) {
  return (
    <div className="rounded-widget bg-canvas p-5 border border-line space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
        <div>
          <p className="text-[12px] uppercase tracking-[0.06em] text-muted font-semibold">
            Official Fee Receipt
          </p>
          <p className="font-display text-[18px] font-bold text-ink">
            {payment.receipt_no}
          </p>
        </div>
        <StatusPill
          tone={
            payment.status === "Paid"
              ? "mint"
              : payment.status === "Installment plan"
              ? "butter"
              : "rose"
          }
        >
          {payment.status}
        </StatusPill>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[14px]">
        <div>
          <span className="text-muted block text-[12px]">Student</span>
          <strong className="text-ink">{student.full_name}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Batch</span>
          <strong className="text-ink">{batch?.name ?? "Web Dev — Batch 04"}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Plan</span>
          <strong className="text-ink">{payment.instalment_label}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Paid date</span>
          <strong className="text-ink">{payment.paid_at ?? "Pending"}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Amount paid</span>
          <strong className="text-mint">{formatPKR(payment.paid_pkr)}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Balance due</span>
          <strong className="text-ink">{formatPKR(payment.due_pkr)}</strong>
        </div>
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between no-print">
        <span className="text-[12px] text-muted">
          Forgeline Academy · Johar Town, Lahore
        </span>
        <Button variant="ink" size="sm" onClick={() => window.print()}>
          <Printer size={15} strokeWidth={1.75} />
          Print receipt
        </Button>
      </div>
    </div>
  );
}

```


## `components/domain/CourseBanners.tsx`

```tsx
"use client";

import React from "react";
import Link from "next/link";
import { Play, Users } from "lucide-react";
import { Course, CourseIllustration } from "@/lib/types";
import {
  ArrowCircle as ActionArrowCircle,
} from "@/components/ui/Button";
import {
  IsoChartCube,
  IsoCodeBlocks,
  IsoLaptop,
  IsoPenTool,
  IsoShield,
  RetroDeskScene,
} from "@/components/illustrations";
import { formatPKR } from "@/lib/utils";

export function CourseIllustrationSlot({
  kind,
  className,
}: {
  kind: CourseIllustration;
  className?: string;
}) {
  switch (kind) {
    case "code-blocks":
      return <IsoCodeBlocks className={className} />;
    case "laptop":
      return <IsoLaptop className={className} />;
    case "pen-tool":
      return <IsoPenTool className={className} />;
    case "chart-cube":
      return <IsoChartCube className={className} />;
    case "shield":
      return <IsoShield className={className} />;
  }
}

export type BannerTheme = "white" | "ink" | "electric" | "lilac" | "volt";

const bannerThemeMap: Record<
  BannerTheme,
  {
    bg: string;
    title: string;
    body: string;
    statBorder: string;
    statLabel: string;
    tagBg: string;
    arrowTone: "volt" | "ink";
    supportPill: string;
  }
> = {
  white: {
    bg: "bg-surface border border-line",
    title: "text-ink",
    body: "text-text",
    statBorder: "border-line bg-canvas/50",
    statLabel: "text-muted",
    tagBg: "bg-electric-50 text-electric",
    arrowTone: "volt",
    supportPill: "bg-mint-bg text-mint",
  },
  ink: {
    bg: "bg-ink",
    title: "text-white",
    body: "text-white/85",
    statBorder: "border-white/25 bg-graphite",
    statLabel: "text-white/80",
    tagBg: "bg-volt text-ink",
    arrowTone: "volt",
    supportPill: "bg-white/15 text-white",
  },
  electric: {
    bg: "bg-electric",
    title: "text-white",
    body: "text-white/90",
    statBorder: "border-white/30 bg-white/10",
    statLabel: "text-white/85",
    tagBg: "bg-volt text-ink",
    arrowTone: "volt",
    supportPill: "bg-white text-electric",
  },
  lilac: {
    bg: "bg-lilac-bg",
    title: "text-ink",
    body: "text-text",
    statBorder: "border-ink/15 bg-surface/75",
    statLabel: "text-muted",
    tagBg: "bg-ink text-white",
    arrowTone: "volt",
    supportPill: "bg-surface text-ink",
  },
  volt: {
    bg: "bg-volt",
    title: "text-ink",
    body: "text-ink/85",
    statBorder: "border-ink/20 bg-butter-bg/75",
    statLabel: "text-ink/80",
    tagBg: "bg-ink text-white",
    arrowTone: "ink",
    supportPill: "bg-surface text-ink",
  },
};

export function CourseBanner({
  course,
  theme,
  onOpenDetail,
}: {
  course: Course;
  theme: BannerTheme;
  onOpenDetail: (course: Course) => void;
}) {
  const t = bannerThemeMap[theme];

  return (
    <article
      className={`group relative overflow-visible rounded-panel p-6 sm:p-8 transition-colors ${t.bg}`}
      data-surface={
        theme === "electric" ? "electric" : theme === "ink" ? "dark" : undefined
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Columns 1–7: Text + Stats + Career support aligned to stat boxes bottom */}
        <div className="md:col-span-7 order-2 md:order-1">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h3
              className={`font-display font-semibold text-[clamp(1.35rem,2vw,1.75rem)] leading-tight ${t.title}`}
            >
              {course.title}
            </h3>
            <span
              className={`rounded-pill px-3.5 py-1 text-[14px] font-semibold ${t.tagBg}`}
            >
              {course.tag}
            </span>
          </div>

          <p className={`text-[16px] leading-relaxed mb-5 ${t.body}`}>
            {course.description}
          </p>

          {/* Stat boxes + bottom-aligned Career support & Arrow */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1">
              <div
                className={`rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Duration
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.duration_label}
                </div>
              </div>
              <div
                className={`rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Curriculum
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.modules_count} modules
                </div>
              </div>
              <div
                className={`col-span-2 sm:col-span-1 rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Portfolio
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.projects_count} projects
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-start sm:self-end">
              <span
                className={`rounded-pill px-4 py-2 text-[14px] font-semibold ${t.supportPill}`}
              >
                Career support
              </span>
              <button
                type="button"
                aria-label={`Inspect ${course.title} curriculum`}
                onClick={() => onOpenDetail(course)}
                className="inline-flex items-center focus-visible:rounded-pill"
              >
                <ActionArrowCircle
                  tone={t.arrowTone}
                  size="lg"
                  rotateOnGroupHover
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className={`text-[16px] font-semibold ${t.title}`}>
              {formatPKR(course.fee_pkr)} · {course.instalments_count} instalments
            </span>
            <span className={`text-[14px] font-medium ${t.statLabel}`}>
              Next batch {course.next_batch_date} · {course.seats_left} seats left
            </span>
          </div>
        </div>

        {/* Columns 8–12: 3D Clay Object (240px desktop overflowing top/right ~24px; 140px mobile above text) */}
        <div className="md:col-span-5 order-1 md:order-2 flex justify-center md:justify-end items-center md:-mr-6 md:-mt-6 relative z-20 pointer-events-none">
          <div className="transition-transform duration-200 ease-out group-hover:-translate-y-2 group-hover:-rotate-3">
            <CourseIllustrationSlot
              kind={course.illustration}
              className="w-[140px] h-[140px] md:w-[240px] md:h-[240px]"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export function MiniCourseBanner({
  course,
  tint,
  href,
}: {
  course: Course;
  tint: "lilac" | "ink" | "volt";
  href: string;
}) {
  const cls =
    tint === "ink"
      ? "bg-ink text-white"
      : tint === "volt"
      ? "bg-volt text-ink"
      : "bg-lilac-bg text-ink";

  return (
    <Link
      href={href}
      className={`group relative min-w-0 flex items-center justify-between gap-3 rounded-panel p-5 overflow-visible transition-colors ${cls}`}
    >
      <div className="min-w-0">
        <span
          className={`inline-block rounded-pill px-2.5 py-0.5 text-[12px] font-semibold mb-2 ${
            tint === "ink"
              ? "bg-volt text-ink"
              : tint === "volt"
              ? "bg-ink text-white"
              : "bg-surface text-ink"
          }`}
        >
          {course.category}
        </span>
        <h3 className="font-display text-[17px] font-semibold leading-snug truncate">
          {course.title}
        </h3>
        <p
          className={`text-[14px] mt-1 ${
            tint === "ink" ? "text-white/75" : "text-ink/75"
          }`}
        >
          {course.modules_count} modules · {course.duration_label}
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:block transition-transform duration-200 group-hover:-translate-y-2 group-hover:-rotate-3">
          <CourseIllustrationSlot
            kind={course.illustration}
            className="w-16 h-16"
          />
        </div>
        <ActionArrowCircle
          tone={tint === "volt" ? "ink" : "volt"}
          size="md"
          rotateOnGroupHover
        />
      </div>
    </Link>
  );
}

export function ClassHeroBanner({
  title,
  lessonsLabel,
  nextLabel,
  playHref,
}: {
  title: string;
  lessonsLabel: string;
  nextLabel: string;
  playHref: string;
}) {
  return (
    <section
      data-surface="electric"
      className="relative rounded-panel bg-electric text-white p-6 sm:p-8 pb-10 mb-6 overflow-visible"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-pill bg-volt text-ink px-3.5 py-1 text-[13px] font-bold mb-4">
            <span>{nextLabel}</span>
          </div>
          <h2 className="font-display text-[clamp(1.35rem,2.4vw,2rem)] font-semibold leading-tight text-white">
            {title}
          </h2>
          <p className="text-[16px] text-white/85 mt-2">{lessonsLabel}</p>

          <div className="flex items-center gap-3 mt-5">
            <div className="flex -space-x-2">
              {["HR", "MI", "US", "FN"].map((ini, i) => (
                <span
                  key={ini}
                  className="w-8 h-8 rounded-pill border-2 border-electric bg-surface text-ink text-[11px] font-bold inline-flex items-center justify-center"
                  style={{ zIndex: 4 - i }}
                >
                  {ini}
                </span>
              ))}
            </div>
            <span className="text-[14px] font-medium text-white/90">
              +27 classmates
            </span>
          </div>
        </div>

        <div className="flex justify-center md:justify-end shrink-0 pointer-events-none">
          <RetroDeskScene className="w-52 h-40 sm:w-60 sm:h-44" />
        </div>
      </div>

      {/* Round --ink play button notched into bottom edge */}
      <Link
        href={playHref}
        aria-label="Resume next lesson in player"
        className="absolute -bottom-6 left-8 w-14 h-14 rounded-pill bg-ink text-white border-4 border-canvas inline-flex items-center justify-center hover:bg-volt hover:text-ink transition-colors active:scale-[0.97]"
      >
        <Play size={22} strokeWidth={1.75} fill="currentColor" />
      </Link>
    </section>
  );
}

```


## `components/domain/CourseBuilderView.tsx`

```tsx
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
    uploadLessonVideo,
    createModule,
    renameModule,
    deleteModule,
    reorderModule,
    attachResource,
    removeResource,
    createCourse,
    updateCourse,
  } = useAppStore();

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
        uploadLessonVideo(editingLesson.id, videoFile);
      }
      if (resourceFile) {
        attachResource(editingLesson.id, {
          label: resourceFile.name,
          file_type: fileTypeFromName(resourceFile.name),
          size: formatBytes(resourceFile.size),
        });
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
    if (pending.videoFile) uploadLessonVideo(created.id, pending.videoFile);
    if (pending.resourceFile) {
      attachResource(created.id, {
        label: pending.resourceFile.name,
        file_type: fileTypeFromName(pending.resourceFile.name),
        size: formatBytes(pending.resourceFile.size),
      });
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

    const thumb = courseThumbPreview || courseForm.thumbnail_url || undefined;
    if (courseModalMode === "create") {
      createCourse({
        title: courseForm.title.trim(),
        category: courseForm.category,
        description: courseForm.description.trim() || "Course description coming soon.",
        duration_label: courseForm.duration_label.trim() || "12 weeks",
        fee_pkr: fee,
        instalments_count: inst,
        thumbnail_url: thumb,
      });
    } else {
      updateCourse(activeCourse.id, {
        title: courseForm.title.trim(),
        description: courseForm.description.trim(),
        duration_label: courseForm.duration_label.trim(),
        fee_pkr: fee,
        instalments_count: inst,
        thumbnail_url: thumb,
      });
    }
    setTimeout(() => {
      setCourseSubmitting(false);
      setCourseModalMode(null);
    }, 600);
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
    </div>
  );
}


```


## `components/domain/MessagesInboxView.tsx`

```tsx
"use client";

import React, { useState } from "react";
import { Megaphone } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Role } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Tabs } from "@/components/ui/Tabs";
import { StatusPill } from "@/components/ui/Badges";
import { ChatThread, InboxConversation, InboxList } from "@/components/domain/MessagingWidgets";

export function MessagesInboxView({ role }: { role: Role }) {
  const {
    profiles,
    messages,
    announcements,
    batches,
    enrollments,
    currentProfile,
    sendMessage,
    markAnnouncementRead,
    searchQuery,
    unreadAnnouncementsCount,
  } = useAppStore();

  const [tab, setTab] = useState<"direct" | "announcements">("direct");

  // Build 1-on-1 threads visible to current role. Peers are limited to users
  // the current user can actually reach: existing thread participants,
  // batchmates/instructors of their batches, and the admin desk.
  const dmMessages = messages.filter((m) => !m.batch_id);

  const reachableIds = new Set<string>();
  dmMessages.forEach((m) => {
    if (m.sender_id === currentProfile.id && m.recipient_id) {
      reachableIds.add(m.recipient_id);
    }
    if (m.recipient_id === currentProfile.id) {
      reachableIds.add(m.sender_id);
    }
  });
  enrollments.forEach((e) => {
    if (e.student_id !== currentProfile.id) reachableIds.add(e.student_id);
  });
  const myBatchIds = new Set([
    ...enrollments.map((e) => e.batch_id),
    ...(role === "instructor" ? batches.map((b) => b.id) : []),
  ]);
  batches
    .filter((b) => myBatchIds.has(b.id))
    .forEach((b) => reachableIds.add(b.instructor_id));
  profiles
    .filter((p) => p.role === "admin")
    .forEach((p) => reachableIds.add(p.id));

  const peers = profiles.filter(
    (p) => p.id !== currentProfile.id && reachableIds.has(p.id)
  );

  const conversations: InboxConversation[] = peers
    .filter((p) =>
      searchQuery
        ? p.full_name.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .map((peer) => {
      const threadMsgs = dmMessages.filter(
        (m) =>
          (m.sender_id === peer.id && m.recipient_id === currentProfile.id) ||
          (m.sender_id === currentProfile.id && m.recipient_id === peer.id)
      );
      const lastMsg = threadMsgs[threadMsgs.length - 1];
      const unreadCount = threadMsgs.filter(
        (m) => m.is_unread && m.sender_id === peer.id
      ).length;
      const defaultThreadId = [currentProfile.id, peer.id].sort().join("-");
      return {
        threadId: lastMsg?.thread_id ?? defaultThreadId,
        peer,
        preview: lastMsg?.body ?? "Start a conversation",
        time: lastMsg?.sent_at ?? "—",
        unreadCount,
      };
    })
    .sort((a, b) => (b.unreadCount > 0 ? 1 : 0) - (a.unreadCount > 0 ? 1 : 0));

  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    conversations[0]?.threadId ?? ""
  );

  const selectedConv =
    conversations.find((c) => c.threadId === selectedThreadId) ??
    conversations[0];

  const activeThreadMessages = selectedConv
    ? dmMessages.filter(
        (m) =>
          m.thread_id === selectedConv.threadId ||
          (m.sender_id === selectedConv.peer.id &&
            m.recipient_id === currentProfile.id) ||
          (m.sender_id === currentProfile.id &&
            m.recipient_id === selectedConv.peer.id)
      )
    : [];

  return (
    <div className="space-y-5">
      <Tabs
        value={tab}
        onChange={(v) => setTab(v as "direct" | "announcements")}
        items={[
          { id: "direct", label: "Direct" },
          {
            id: "announcements",
            label: "Announcements",
            badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined,
          },
        ]}
      />

      {tab === "direct" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Widget title="Conversations" className="lg:col-span-5">
            <InboxList
              conversations={conversations}
              selectedThreadId={selectedConv?.threadId ?? ""}
              onSelect={setSelectedThreadId}
            />
          </Widget>

          <Widget className="lg:col-span-7 flex flex-col">
            {selectedConv ? (
              <ChatThread
                title={selectedConv.peer.full_name}
                subtitle={`${selectedConv.peer.role} · ${selectedConv.peer.email}`}
                messages={activeThreadMessages}
                profiles={profiles}
                currentProfileId={currentProfile.id}
                onSend={(text) =>
                  sendMessage(selectedConv.threadId, text, {
                    recipient_id: selectedConv.peer.id,
                  })
                }
              />
            ) : (
              <p className="text-[15px] text-muted py-12 text-center">
                Select a conversation to reply.
              </p>
            )}
          </Widget>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => {
            const batch = batches.find((b) => b.id === ann.batch_id);
            const author = profiles.find((p) => p.id === ann.author_id);
            return (
              <Widget key={ann.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-10 h-10 rounded-pill inline-flex items-center justify-center shrink-0 ${
                        ann.is_read
                          ? "bg-canvas text-muted"
                          : "bg-volt text-ink"
                      }`}
                    >
                      <Megaphone size={18} strokeWidth={1.75} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusPill tone={ann.is_read ? "neutral" : "electric"}>
                          {ann.tag}
                        </StatusPill>
                        <span className="text-[13px] text-muted">
                          {batch?.name ?? "All batches"} · {ann.created_at}
                        </span>
                      </div>
                      <h3 className="font-heading text-[18px] font-semibold text-ink">
                        {ann.title}
                      </h3>
                      <p className="text-[15px] text-text mt-1 max-w-[65ch]">
                        {ann.body}
                      </p>
                      <p className="text-[13px] text-muted mt-2">
                        Posted by {author?.full_name ?? "Instructor"} ·{" "}
                        {ann.read_count}/{ann.total_recipients} read
                      </p>
                    </div>
                  </div>

                  {!ann.is_read ? (
                    <button
                      type="button"
                      onClick={() => markAnnouncementRead(ann.id)}
                      className="rounded-pill bg-electric-50 text-electric px-3.5 py-1.5 text-[13px] font-semibold hover:bg-electric hover:text-white transition-colors"
                    >
                      Mark as read
                    </button>
                  ) : (
                    <StatusPill tone="mint">Read</StatusPill>
                  )}
                </div>
              </Widget>
            );
          })}
        </div>
      )}
    </div>
  );
}

```


## `components/domain/QuizModal.tsx`

```tsx
"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/Overlays";
import { Button } from "@/components/ui/Button";
import { Assignment, QuizQuestion } from "@/lib/types";
import { useAppStore } from "@/lib/store";

export function QuizModal({
  open,
  onClose,
  assignment,
  questions,
}: {
  open: boolean;
  onClose: () => void;
  assignment: Assignment | null;
  questions: QuizQuestion[];
}) {
  const { submitAssignment } = useAppStore();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(
    null
  );

  const totalMarks = useMemo(
    () => questions.reduce((s, q) => s + q.marks, 0),
    [questions]
  );

  React.useEffect(() => {
    if (open) {
      setStep(0);
      setAnswers({});
      setResult(null);
      setSubmitting(false);
    }
  }, [open, assignment?.id]);

  if (!assignment) return null;

  const current = questions[step];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;

  const computeScore = () => {
    let score = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correct_index) score += q.marks;
    }
    return score;
  };

  const handleSubmit = () => {
    if (submitting || !allAnswered) return;
    setSubmitting(true);
    const score = computeScore();
    const passed = score >= assignment.pass_mark;
    submitAssignment(assignment.id, { answers });
    setResult({ score, passed });
    setSubmitting(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={assignment.title}
      subtitle={`Quiz · ${questions.length} questions · Pass mark ${assignment.pass_mark}/${assignment.max_score}`}
      maxWidth="max-w-xl"
    >
      {result ? (
        <div className="flex flex-col items-center text-center gap-4 py-6">
          {result.passed ? (
            <CheckCircle2 size={44} strokeWidth={1.5} className="text-mint" />
          ) : (
            <XCircle size={44} strokeWidth={1.5} className="text-rose" />
          )}
          <div>
            <p className="font-display text-[24px] font-semibold text-ink">
              {result.score}/{totalMarks || assignment.max_score}
            </p>
            <p className="text-[15px] text-muted mt-1">
              {result.passed
                ? "You passed this quiz. Nice work."
                : `Below the pass mark of ${assignment.pass_mark}. Review the module and try again.`}
            </p>
          </div>
          <Button variant="electric" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : questions.length === 0 ? (
        <p className="text-[15px] text-muted py-6 text-center">
          This quiz has no questions yet. Check back later.
        </p>
      ) : (
        <div className="space-y-4">
          {/* Progress */}
          <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
            <span>
              Question {step + 1} of {questions.length}
            </span>
            <span>{answeredCount} answered</span>
          </div>
          <div
            className="h-2 w-full rounded-pill bg-electric-50 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(((step + 1) / questions.length) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Quiz progress"
          >
            <div
              className="h-full bg-electric rounded-pill transition-all"
              style={{ width: `${((step + 1) / questions.length) * 100}%` }}
            />
          </div>

          <fieldset className="space-y-3">
            <legend className="text-[16px] font-semibold text-ink leading-relaxed">
              {current.question}
            </legend>
            {current.options.map((opt, oi) => (
              <label
                key={oi}
                className={`flex items-center gap-3 rounded-row border px-4 py-3 cursor-pointer transition-colors ${
                  answers[current.id] === oi
                    ? "border-electric bg-electric-50"
                    : "border-line bg-surface hover:border-electric"
                }`}
              >
                <input
                  type="radio"
                  name={`quiz-${current.id}`}
                  checked={answers[current.id] === oi}
                  onChange={() =>
                    setAnswers((prev) => ({ ...prev, [current.id]: oi }))
                  }
                  className="w-4 h-4 accent-[#2F5BFF]"
                />
                <span className="text-[15px] text-text">{opt}</span>
              </label>
            ))}
          </fieldset>

          <div className="flex items-center justify-between pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft size={15} strokeWidth={1.75} />
              Back
            </Button>
            {step < questions.length - 1 ? (
              <Button
                variant="electric"
                size="sm"
                onClick={() => setStep((s) => Math.min(questions.length - 1, s + 1))}
                disabled={answers[current.id] === undefined}
              >
                Next
                <ArrowRight size={15} strokeWidth={1.75} />
              </Button>
            ) : (
              <Button
                variant="electric"
                size="sm"
                onClick={handleSubmit}
                disabled={!allAnswered || submitting}
              >
                {submitting ? "Submitting…" : "Submit quiz"}
              </Button>
            )}
          </div>
          {!allAnswered && step === questions.length - 1 && (
            <p className="text-[13px] text-muted text-right">
              Answer all {questions.length} questions to submit.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

```


## `components/layout/AppShell.tsx`

```tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  LucideIcon,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { can, NAV_BY_ROLE, ROLE_HOME } from "@/lib/auth/permissions";
import { logout as apiLogout, login as apiLogin } from "@/lib/api/auth";
import { DEMO_CREDENTIALS } from "@/lib/auth/demo";
import { Role } from "@/lib/types";
import { ArrowCircle, Button, IconButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badges";
import { Drawer, Modal, Popover } from "@/components/ui/Overlays";
import { Input, Select } from "@/components/ui/FormControls";
import { ProgressRing } from "@/components/data/Progress";
import { formatPKR } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeTone?: "volt" | "electric";
};

function BrandMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span className="w-8 h-8 rounded-[10px] bg-electric inline-flex items-center justify-center shrink-0">
        <span className="w-3 h-3 rounded-[3px] bg-volt inline-block" />
      </span>
      {!collapsed && (
        <span className="font-display text-[18px] font-bold tracking-tight text-electric">
          Forgeline
        </span>
      )}
    </Link>
  );
}

function PromoCard({
  role,
  pendingDuesTotal,
  toGradeCount,
  collapsed,
}: {
  role: Role;
  pendingDuesTotal: number;
  toGradeCount: number;
  collapsed: boolean;
}) {
  if (collapsed) return null;

  const content =
    role === "student"
      ? {
          text: "Batch 05 opens 05 Jan. Refer a friend, get PKR 5,000 off your next instalment.",
          href: "/student/classes",
          label: "View batch perks",
        }
      : role === "admin"
      ? {
          text: `${formatPKR(pendingDuesTotal)} in dues pending. Review fees →`,
          href: "/admin/fees",
          label: "Review pending fees",
        }
      : {
          text: `${toGradeCount} submissions waiting. Open grading →`,
          href: "/instructor/grading",
          label: "Open grading queue",
        };

  return (
    <Link
      href={content.href}
      aria-label={content.label}
      data-surface="dark"
      className="group block rounded-[20px] bg-ink text-white p-4 mt-4 transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="w-7 h-7 rounded-pill bg-volt text-ink inline-flex items-center justify-center">
          <Sparkles size={15} strokeWidth={2} />
        </span>
        <ArrowCircle tone="volt" size="sm" rotateOnGroupHover />
      </div>
      <p className="text-[13px] font-medium leading-snug text-white/90">
        {content.text}
      </p>
    </Link>
  );
}

const NAV_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Students: Users,
  Batches: Layers,
  Fees: CreditCard,
  Courses: GraduationCap,
  Announcements: Megaphone,
  Messages: MessageSquare,
  Assignments: CheckSquare,
  Grading: FileCheck2,
  "My Classes": BookOpen,
  Schedule: Calendar,
  Certificate: Award,
  Profile: Settings,
};

export function AppShell({
  role,
  title,
  dateLabel = "Friday, 11 December 2026",
  rightWidget,
  children,
}: {
  role: Role;
  title: string;
  dateLabel?: string;
  rightWidget?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    session,
    sessionReady,
    scope,
    enrollments,
    courses,
    batches,
    notifications,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    toGradeCount,
    pendingDuesTotal,
    unreadAnnouncementsCount,
    unreadDirectMessagesCount,
    pushToast,
    currentProfile,
  } = useAppStore();

  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [campusPref, setCampusPref] = useState("Johar Town, Lahore");

  const activeProfile = currentProfile;

  const roleNotifications = notifications.filter(
    (n) => n.role === (session?.role ?? role)
  );
  const unreadBellCount = roleNotifications.filter((n) => n.unread).length;

  // Sidebar navigation is generated from the permission map: a role never sees
  // links it cannot open.
  const navItems: NavItem[] = NAV_BY_ROLE[role]
    .filter((item) => can(scope.role, item.permission))
    .map((item) => {
      const icon = NAV_ICONS[item.label] ?? LayoutDashboard;
      const badge =
        item.href === "/instructor/grading" || item.href === "/admin"
          ? toGradeCount > 0
            ? toGradeCount
            : undefined
          : item.href === "/admin/fees"
          ? pendingDuesTotal > 0
            ? "Dues"
            : undefined
          : item.href === "/student/messages" || item.href === "/instructor/messages" || item.href === "/admin/messages"
          ? unreadDirectMessagesCount +
            (role === "student" ? unreadAnnouncementsCount : 0) >
            0
            ? unreadDirectMessagesCount +
              (role === "student" ? unreadAnnouncementsCount : 0)
            : undefined
          : item.href === "/student/classes"
          ? "New"
          : undefined;
      const badgeTone =
        item.href === "/admin/fees" || item.href === "/instructor/grading"
          ? ("volt" as const)
          : ("volt" as const);
      return {
        href: item.href,
        label: item.label,
        icon,
        badge,
        badgeTone,
      };
    });

  const isNavActive = (href: string) => {
    if (href === "/student" || href === "/instructor" || href === "/admin") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  // Profile panel 3 progress rings per role
  const studentRings: {
    value: number;
    label: string;
    sublabel: string;
    large: boolean;
  }[] = enrollments.slice(0, 3).map((e) => {
    const course = courses.find((c) => c.id === e.course_id);
    return {
      value: e.progress_pct,
      label: course?.title ?? "Course",
      sublabel: e.level,
      large: false,
    };
  });
  while (studentRings.length < 3) {
    studentRings.push({ value: 0, label: "—", sublabel: "", large: false });
  }
  studentRings[1] = { ...studentRings[1], large: true };

  const ringSet =
    role === "student"
      ? studentRings
      : role === "instructor"
      ? [
          {
            value: batches[1]?.completion_pct ?? 66,
            label: "Data B-02",
            sublabel: "22 students",
            large: false,
          },
          {
            value: batches[0]?.completion_pct ?? 80,
            label: "Web B-04",
            sublabel: "28 students",
            large: true,
          },
          {
            value: batches[2]?.completion_pct ?? 72,
            label: "UI/UX B-03",
            sublabel: "24 students",
            large: false,
          },
        ]
      : [
          {
            value: 86,
            label: "Attendance",
            sublabel: "All batches",
            large: false,
          },
          {
            value: 71,
            label: "Completion",
            sublabel: "Academy avg",
            large: true,
          },
          {
            value: 79,
            label: "Fee Paid",
            sublabel: "This term",
            large: false,
          },
        ];

  const handleLogout = async () => {
    await apiLogout();
    window.location.href = "/login";
  };

  const handleSwitchWorkspace = async (r: Role) => {
    const creds = DEMO_CREDENTIALS[r];
    const result = await apiLogin({
      role: r,
      email: creds.email,
      password: creds.password,
    });
    if (result.ok) {
      window.location.href = ROLE_HOME[r];
    } else {
      pushToast("Could not switch workspace. Try again.", "rose");
    }
  };

  const profileSubtitle =
    role === "student"
      ? "Student · Web Dev — Batch 04"
      : role === "instructor"
      ? "Lead Instructor · 3 Batches"
      : "Academy Operations · Lahore";

  const renderRightPanelContent = () => (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center pb-5 border-b border-line">
        <span
          className="w-16 h-16 rounded-pill text-white font-display text-[20px] font-bold inline-flex items-center justify-center mb-3"
          style={{ backgroundColor: activeProfile.avatar_color }}
        >
          {activeProfile.avatar_initials}
        </span>
        <h2 className="font-heading text-[18px] font-semibold text-ink">
          {activeProfile.full_name}
        </h2>
        <p className="text-[13px] text-muted mt-0.5">{profileSubtitle}</p>

        {/* 3 progress rings (middle one larger) */}
        <div className="grid grid-cols-3 items-end gap-2 w-full mt-5">
          {ringSet.map((r) => (
            <ProgressRing
              key={r.label}
              value={r.value}
              size={r.large ? 86 : 64}
              strokeWidth={r.large ? 8 : 6}
              label={r.label}
              sublabel={r.sublabel}
            />
          ))}
        </div>
      </div>

      {rightWidget && (
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {rightWidget}
        </motion.div>
      )}
    </div>
  );

  if (!sessionReady) {
    return (
      <div className="min-h-screen bg-canvas p-4 sm:p-6 flex flex-col gap-4">
        <div className="h-10 w-64 rounded-pill bg-surface animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-widget bg-surface animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-widget bg-surface animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas p-2 sm:p-3 lg:p-4 pb-24 md:pb-4 overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-pill focus:bg-electric focus:px-5 focus:py-2.5 focus:text-[14px] focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto max-w-[1440px] rounded-frame bg-canvas flex gap-4 items-start">
        {/* LEFT SIDEBAR: Desktop collapsible (248px / 76px) + Tablet rail (76px) */}
        <aside
          className={`hidden md:flex flex-col justify-between rounded-panel bg-surface p-3.5 sticky top-4 shrink-0 transition-all duration-200 min-h-[calc(100vh-2rem)] ${
            collapsed ? "w-[76px]" : "md:w-[76px] xl:w-[248px]"
          }`}
        >
          <div>
            {/* Brand + Collapse button */}
            <div className="flex items-center justify-between gap-2 px-1.5 pb-5">
              <div className="hidden xl:block">
                <BrandMark collapsed={collapsed} />
              </div>
              <div className="xl:hidden">
                <BrandMark collapsed={true} />
              </div>
              <button
                type="button"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => setCollapsed((c) => !c)}
                className="hidden xl:inline-flex w-8 h-8 rounded-pill bg-electric-50 text-electric items-center justify-center hover:bg-electric hover:text-white transition-colors shrink-0"
              >
                {collapsed ? (
                  <ChevronRight size={16} strokeWidth={1.75} />
                ) : (
                  <ChevronLeft size={16} strokeWidth={1.75} />
                )}
              </button>
            </div>

            {/* Navigation */}
            <nav aria-label={`${role} navigation`} className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={`relative flex items-center justify-between gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                      active ? "text-electric" : "text-muted hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={`active-nav-pill-${role}`}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-pill bg-electric-50"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon
                        size={20}
                        strokeWidth={1.75}
                        className="shrink-0"
                      />
                      <span
                        className={`truncate ${
                          collapsed ? "hidden" : "hidden xl:inline"
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>

                    {item.badge !== undefined && !collapsed && (
                      <span className="relative z-10 hidden xl:inline-flex">
                        <Badge tone={item.badgeTone ?? "volt"}>
                          {item.badge}
                        </Badge>
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="my-4 h-px bg-line" />

            {/* Settings & Log out */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Settings"
                className="w-full flex items-center gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold text-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <Settings size={20} strokeWidth={1.75} className="shrink-0" />
                <span
                  className={collapsed ? "hidden" : "hidden xl:inline"}
                >
                  Settings
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                className="w-full flex items-center gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold text-muted hover:text-rose hover:bg-rose-bg/50 transition-colors"
              >
                <LogOut size={20} strokeWidth={1.75} className="shrink-0" />
                <span
                  className={collapsed ? "hidden" : "hidden xl:inline"}
                >
                  Log out
                </span>
              </button>
            </div>
          </div>

          <div className="hidden xl:block">
            <PromoCard
              role={role}
              pendingDuesTotal={pendingDuesTotal}
              toGradeCount={toGradeCount}
              collapsed={collapsed}
            />
          </div>
        </aside>

        {/* MAIN CANVAS */}
        <main
          id="main-content"
          className="flex-1 min-w-0 px-1 sm:px-2 py-2"
        >
          {/* PageHeader */}
          <header className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="font-heading font-semibold text-[clamp(1.75rem,2.5vw+0.8rem,2.75rem)] leading-[1.1] text-ink">
                {title}
              </h1>
              <p className="text-[14px] font-medium text-muted mt-1.5">
                {dateLabel}
              </p>
            </div>

            <div className="flex items-center gap-2.5 relative">
              <IconButton
                label="Search current page"
                active={searchOpen || Boolean(searchQuery)}
                onClick={() => setSearchOpen((o) => !o)}
              >
                <Search size={20} strokeWidth={1.75} />
              </IconButton>

              <div className="relative">
                <IconButton
                  label="Notifications"
                  active={bellOpen}
                  hasDot={unreadBellCount > 0}
                  aria-expanded={bellOpen}
                  onClick={() => setBellOpen((o) => !o)}
                >
                  <Bell size={20} strokeWidth={1.75} />
                </IconButton>

                <Popover
                  open={bellOpen}
                  onClose={() => setBellOpen(false)}
                  className="w-80 sm:w-96"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                    <span className="font-heading text-[16px] font-semibold text-ink">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="text-[13px] font-semibold text-electric hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-line max-h-72 overflow-y-auto mt-1">
                    {roleNotifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setBellOpen(false)}
                        className="flex items-start gap-2.5 py-3 hover:bg-canvas px-1.5 rounded-row"
                      >
                        <span
                          className={`w-2 h-2 rounded-pill mt-2 shrink-0 ${
                            n.unread ? "bg-volt ring-2 ring-ink/20" : "bg-line"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-ink leading-snug">
                            {n.title}
                          </p>
                          <p className="text-[12px] text-muted mt-0.5">
                            {n.time}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </Popover>
              </div>

              {/* <1280px Right Panel Avatar Slide-Over Trigger */}
              <button
                type="button"
                aria-label="Open profile and activity panel"
                aria-expanded={rightDrawerOpen}
                onClick={() => setRightDrawerOpen(true)}
                className="xl:hidden w-11 h-11 rounded-pill text-white text-[14px] font-bold inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: activeProfile.avatar_color }}
              >
                {activeProfile.avatar_initials}
              </button>
            </div>
          </header>

          {/* Search Filter Bar when toggled */}
          {searchOpen && (
            <div className="mb-5 rounded-widget bg-surface p-3 flex items-center gap-3 shadow-subtle">
              <Search size={18} strokeWidth={1.75} className="text-muted ml-2 shrink-0" />
              <label htmlFor="workspace-search" className="sr-only">
                Filter lists on this page
              </label>
              <input
                id="workspace-search"
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter courses, students, lessons, or assignments..."
                className="flex-1 h-9 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-[13px] font-semibold text-electric px-2"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                }}
                className="w-8 h-8 rounded-pill bg-canvas text-ink inline-flex items-center justify-center"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
          )}

          {/* Motion 1: Page Enter (fade + rise 12px) */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="space-y-5"
          >
            {children}
          </motion.div>
        </main>

        {/* RIGHT PANEL: Sticky on >=1280px */}
        <aside className="hidden xl:block w-[300px] shrink-0 rounded-panel bg-surface p-5 sticky top-4">
          {renderRightPanelContent()}
        </aside>
      </div>

      {/* Tablet / Mobile Right Panel Slide-Over Drawer */}
      <Drawer
        open={rightDrawerOpen}
        onClose={() => setRightDrawerOpen(false)}
        title="Profile & Activity"
        subtitle={profileSubtitle}
      >
        {renderRightPanelContent()}
      </Drawer>

      {/* Mobile Bottom Tab Bar (<768px): 4 primary items + More drawer */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line px-2 py-2 flex items-center justify-around"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-row text-[11px] font-semibold ${
                active ? "text-electric" : "text-muted"
              }`}
            >
              <Icon size={20} strokeWidth={1.75} />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={mobileMoreOpen}
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-row text-[11px] font-semibold text-muted"
        >
          <MoreHorizontal size={20} strokeWidth={1.75} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      <Drawer
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        title="More"
        subtitle={activeProfile.full_name}
      >
        <div className="space-y-2">
          {navItems.slice(4).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMoreOpen(false)}
                className="flex items-center justify-between rounded-row bg-canvas px-4 py-3 font-semibold text-ink"
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} strokeWidth={1.75} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <Badge tone={item.badgeTone ?? "volt"}>{item.badge}</Badge>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMoreOpen(false);
              setSettingsOpen(true);
            }}
            className="w-full flex items-center gap-3 rounded-row bg-canvas px-4 py-3 font-semibold text-ink"
          >
            <Settings size={18} strokeWidth={1.75} />
            Settings
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 rounded-row bg-rose-bg px-4 py-3 font-semibold text-rose"
          >
            <LogOut size={18} strokeWidth={1.75} />
            Log out
          </button>
        </div>
      </Drawer>

      {/* Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Portal settings"
        subtitle="Account preferences & quick role preview"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSettingsOpen(false);
            pushToast("Workspace preferences saved.", "mint");
          }}
          className="space-y-4"
        >
          <Input
            label="Account email"
            value={activeProfile.email}
            readOnly
          />
          <Select
            label="Primary campus"
            value={campusPref}
            onChange={(e) => setCampusPref(e.target.value)}
            options={[
              { value: "Johar Town, Lahore", label: "Johar Town, Lahore" },
              { value: "Online Live Stream", label: "Online Live Stream" },
            ]}
          />
          <div className="pt-2 border-t border-line">
            <p className="text-[13px] font-semibold text-muted mb-2">
              Switch demo workspace
            </p>
            <div className="flex flex-wrap gap-2">
              {(["student", "instructor", "admin"] as Role[]).map((r) => (
                <Button
                  key={r}
                  variant={r === scope.role ? "electric" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSettingsOpen(false);
                    void handleSwitchWorkspace(r);
                  }}
                >
                  <span className="capitalize">{r}</span>
                </Button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="electric">
              Save changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

```


## `components/layout/LandingChrome.tsx`

```tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function LandingFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink p-3 md:p-6 overflow-x-clip">
      <a
        href="#landing-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-pill focus:bg-volt focus:px-5 focus:py-2.5 focus:text-[14px] focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>
      <div id="landing-content" className="w-full space-y-4">
        {children}
      </div>
    </div>
  );
}

export function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    const first = drawerRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  return (
    <header className="rounded-panel bg-surface px-5 sm:px-8 py-3.5">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            <span className="w-7 h-7 rounded-[8px] bg-electric inline-flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-volt inline-block" />
            </span>
            <span className="font-display text-[19px] font-bold tracking-tight text-ink">
              Forgeline
            </span>
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden lg:flex items-center gap-7 text-[15px] font-semibold text-ink"
          >
            <a href="#courses" className="hover:text-electric transition-colors">
              Courses
            </a>
            <a
              href="#how-it-works"
              className="hover:text-electric transition-colors"
            >
              How it works
            </a>
            <a href="#verify" className="hover:text-electric transition-colors">
              Verify certificate
            </a>
            <Link
              href="/login"
              className="hover:text-electric transition-colors"
            >
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="#apply"
              className="hidden sm:inline-flex items-center justify-center rounded-pill bg-electric text-white px-5 h-10 text-[14px] font-semibold hover:opacity-95 active:scale-[0.97] transition-transform"
            >
              Apply for Batch 05
            </a>

            <button
              type="button"
              aria-label={
                menuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-pill bg-canvas text-ink inline-flex items-center justify-center"
            >
              {menuOpen ? (
                <X size={20} strokeWidth={1.75} />
              ) : (
                <Menu size={20} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {menuOpen && (
          <div
            ref={drawerRef}
            className="lg:hidden mt-4 pt-4 border-t border-line flex flex-col gap-2"
          >
            <a
              href="#courses"
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Courses
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              How it works
            </a>
            <a
              href="#verify"
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Verify certificate
            </a>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Sign in
            </Link>
            <a
              href="#apply"
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-center rounded-pill bg-electric text-white h-11 text-[15px] font-semibold"
            >
              Apply for Batch 05
            </a>
          </div>
        )}
      </div>
    </header>
  );
}

```


## `components/ui/Can.tsx`

```tsx
"use client";

import React from "react";
import { can, Permission } from "@/lib/auth/permissions";
import { useAppStore } from "@/lib/store";

// <Can permission="fee:record"> hides actions a role cannot perform.
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { scope } = useAppStore();
  if (!can(scope.role, permission)) return <>{fallback}</>;
  return <>{children}</>;
}

export function useCan(permission: Permission): boolean {
  const { scope } = useAppStore();
  return can(scope.role, permission);
}

```


## `components/ui/ConfirmDialog.tsx`

```tsx
"use client";

import React from "react";
import { Modal } from "./Overlays";
import { Button } from "./Button";

// Destructive actions must name the item being deleted.
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  itemName,
  confirmLabel = "Delete",
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-[15px] text-text leading-relaxed">
        This will permanently remove{" "}
        <strong className="text-ink">&ldquo;{itemName}&rdquo;</strong>. This
        action cannot be undone.
      </p>
      <div className="flex justify-end gap-2 pt-5">
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="electric"
          className="!bg-rose hover:!opacity-90"
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

```


## `.env.example`

```example
# Forgeline Academy — frontend environment template.
# Copy to .env.local and fill in real values. NEVER put the Supabase
# service_role key in this file — it must stay server-side only.

# Supabase project URL (public)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co

# Supabase anon (public) key — safe for the browser with RLS enabled
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Express / REST API base URL used by /lib/api/client.ts
NEXT_PUBLIC_API_URL=http://localhost:4000/api

```


## `lib/api/analytics.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { ACADEMY_STATS } from "@/lib/mock-data";
import { Batch, Course, Enrollment, Profile, Submission } from "@/lib/types";

export type DashboardStats = {
  activeStudents: number;
  publishedCourses: number;
  avgBatchCompletion: number;
  activeBatchesCount: number;
  pendingDuesPkr: number;
  toGradeCount: number;
  myBatches: Batch[];
  myCourses: Course[];
  myStudents: number;
  batchCompletion: { name: string; pct: number }[];
};

export async function getDashboardStats(scope: Scope): Promise<DashboardStats> {
  await apiDelay(150);
  const published = db.courses.filter((c) => c.status === "Published");

  let batches = db.batches;
  let courses = db.courses;
  let toGrade = 0;

  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    batches = db.batches.filter((b) => s.batchIds.includes(b.id));
    courses = db.courses.filter(
      (c) => s.courseIds.includes(c.id) || c.created_by === scope.userId
    );
    toGrade = db.submissions.filter(
      (sub) =>
        sub.status === "submitted" &&
        db.assignments.some(
          (a) =>
            a.id === sub.assignment_id &&
            (s.courseIds.includes(a.course_id) || s.batchIds.includes(a.batch_id))
        )
    ).length;
  } else if (scope.role === "student") {
    const courseIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.course_id)
    );
    const batchIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.batch_id)
    );
    batches = db.batches.filter((b) => batchIds.has(b.id));
    courses = db.courses.filter(
      (c) => courseIds.has(c.id) && c.status === "Published"
    );
  } else {
    toGrade = db.submissions.filter((s) => s.status === "submitted").length;
  }

  const pendingDues = db.payments
    .filter((p) => scope.role === "admin" || p.student_id === scope.userId)
    .reduce((sum, p) => sum + p.due_pkr, 0);

  return {
    activeStudents: ACADEMY_STATS.activeStudents,
    publishedCourses: scope.role === "admin" ? published.length : courses.filter((c) => c.status === "Published").length,
    avgBatchCompletion: ACADEMY_STATS.avgBatchCompletion,
    activeBatchesCount: batches.filter((b) => b.is_active).length || ACADEMY_STATS.activeBatchesCount,
    pendingDuesPkr: scope.role === "admin" ? pendingDues : pendingDues,
    toGradeCount: toGrade,
    myBatches: batches,
    myCourses: courses,
    myStudents:
      scope.role === "instructor"
        ? new Set(
            db.enrollments
              .filter((e) => batches.some((b) => b.id === e.batch_id))
              .map((e) => e.student_id)
          ).size
        : 0,
    batchCompletion: batches.map((b) => ({ name: b.name, pct: b.completion_pct })),
  };
}

export async function listEnrollments(scope: Scope): Promise<Enrollment[]> {
  await apiDelay(120);
  if (scope.role === "admin") return db.enrollments.map((e) => ({ ...e }));
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    return db.enrollments.filter(
      (e) => s.batchIds.includes(e.batch_id) || s.courseIds.includes(e.course_id)
    );
  }
  return db.enrollments
    .filter((e) => e.student_id === scope.userId)
    .map((e) => ({ ...e }));
}

export async function listProfiles(scope: Scope): Promise<Profile[]> {
  await apiDelay(120);
  if (scope.role === "admin") return db.profiles.map((p) => ({ ...p }));
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    const ids = new Set([...s.studentIds, scope.userId]);
    return db.profiles.filter((p) => ids.has(p.id));
  }
  return db.profiles.filter((p) => p.id === scope.userId);
}

export async function listScheduleEvents(scope: Scope) {
  await apiDelay(120);
  if (scope.role === "admin") return db.scheduleEvents.map((e) => ({ ...e }));
  if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).batchIds);
    return db.scheduleEvents.filter((e) => ids.has(e.batch_id));
  }
  const batchIds = new Set(
    db.enrollments
      .filter((e) => e.student_id === scope.userId)
      .map((e) => e.batch_id)
  );
  return db.scheduleEvents.filter((e) => batchIds.has(e.batch_id));
}

export type { Submission };

export async function getAcademyStats() {
  await apiDelay(120);
  const { ACADEMY_STATS } = await import("../mock-data");
  return ACADEMY_STATS;
}

// Public marketing catalog for the landing page — no auth required.
export async function getPublicCatalog() {
  await apiDelay(200);
  const { LEARNING_TRACKS, ACADEMY_STATS } = await import("../mock-data");
  return {
    courses: [...db.courses],
    tracks: LEARNING_TRACKS,
    lessons: db.lessons.map((l) => ({ ...l })),
    modules: db.modules.map((m) => ({ ...m })),
    instructors: db.profiles.filter((p) => p.role === "instructor"),
    stats: ACADEMY_STATS,
  };
}

// Presentational chart fixtures (student dashboard). Served through the
// service layer so pages never import mock-data directly.
export async function getLessonPerformance() {
  await apiDelay(120);
  const { LESSON_PERFORMANCE_DATA } = await import("../mock-data");
  return LESSON_PERFORMANCE_DATA;
}

export async function getTimeSpentWeeks() {
  await apiDelay(120);
  const { TIME_SPENT_WEEKS } = await import("../mock-data");
  return TIME_SPENT_WEEKS;
}

```


## `lib/api/announcements.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Announcement } from "@/lib/types";
import { announcementSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

export type AnnouncementFormInput = z.infer<typeof announcementSchema>;

function scopedBatchIds(scope: Scope): string[] {
  if (scope.role === "admin") return db.batches.map((b) => b.id);
  if (scope.role === "instructor") return instructorScope(scope).batchIds;
  return studentScope(scope).batchIds;
}

export async function listAnnouncements(
  scope: Scope
): Promise<(Announcement & { is_read: boolean })[]> {
  await apiDelay(120);
  const batchIds = scopedBatchIds(scope);
  return db.announcements
    .filter((a) => batchIds.includes(a.batch_id))
    .map((a) => ({
      ...a,
      is_read: db.announcementReads.some(
        (r) => r.announcement_id === a.id && r.user_id === scope.userId
      ),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createAnnouncement(
  scope: Scope,
  input: AnnouncementFormInput
): Promise<Announcement> {
  await apiDelay(400);
  if (scope.role === "student") throw new Error("Forbidden");
  const batch = db.batches.find((b) => b.id === input.batch_id);
  if (!batch) throw new Error("Batch not found.");
  if (scope.role === "instructor" && batch.instructor_id !== scope.userId) {
    throw new Error("You can only post to your own batches.");
  }
  const ann: Announcement = {
    id: `ann-${Date.now().toString(36)}`,
    batch_id: input.batch_id,
    author_id: scope.userId,
    title: input.title,
    body: input.body,
    tag: input.live_link ? "LIVE CLASS" : "UPDATE",
    live_link: input.live_link || undefined,
    created_at: "11 Dec 2026 · Just now",
    read_count: 1,
    total_recipients: batch.student_count,
  };
  db.announcements.unshift(ann);
  return { ...ann };
}

export async function markAnnouncementRead(
  scope: Scope,
  announcementId: string
): Promise<void> {
  await apiDelay(150);
  const ann = db.announcements.find((a) => a.id === announcementId);
  if (!ann) return;
  if (
    scope.role !== "admin" &&
    !scopedBatchIds(scope).includes(ann.batch_id)
  ) {
    return;
  }
  const exists = db.announcementReads.some(
    (r) => r.announcement_id === announcementId && r.user_id === scope.userId
  );
  if (!exists) {
    db.announcementReads.push({
      announcement_id: announcementId,
      user_id: scope.userId,
      read_at: "11 Dec 2026",
    });
    ann.read_count += 1;
  }
}

```


## `lib/api/assignments.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Assignment, QuizQuestion } from "@/lib/types";
import { AssignmentFormInput } from "@/lib/validation/lessons";

export async function listAssignments(scope: Scope): Promise<Assignment[]> {
  await apiDelay(120);
  let items = [...db.assignments];
  if (scope.role === "student") {
    const { courseIds, batchIds } = studentScope(scope);
    items = items.filter(
      (a) => courseIds.includes(a.course_id) || batchIds.includes(a.batch_id)
    );
  } else if (scope.role === "instructor") {
    const s = instructorScope(scope);
    items = items.filter(
      (a) => s.courseIds.includes(a.course_id) || s.batchIds.includes(a.batch_id)
    );
  }
  return items;
}

export async function listQuizQuestions(
  assignmentId: string
): Promise<QuizQuestion[]> {
  await apiDelay(120);
  return (db.quizQuestions[assignmentId] ?? []).map((q) => ({
    ...q,
    options: [...q.options],
  }));
}

export async function createAssignment(
  scope: Scope,
  input: AssignmentFormInput
): Promise<Assignment> {
  await apiDelay(450);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  const course = db.courses.find((c) => c.id === input.course_id);
  if (!course) throw new Error("Course not found.");
  const courseModule = db.modules.find((m) => m.id === input.module_id);
  const batch =
    db.batches.find(
      (b) => b.course_id === input.course_id && b.instructor_id === scope.userId
    ) ?? db.batches.find((b) => b.course_id === input.course_id);

  const assignment: Assignment = {
    id: `asg-${Date.now().toString(36)}`,
    course_id: input.course_id,
    batch_id: batch?.id ?? "batch-web-04",
    module_id: input.module_id,
    kind: input.kind,
    title: input.title,
    module_name: courseModule?.title ?? "General",
    instructions: input.instructions,
    due_date: new Date(input.deadline).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    max_score: input.max_marks,
    pass_mark: input.pass_mark,
    required_for_certificate: input.required_for_certificate,
    submission_type: input.submission_type,
    time_limit_minutes: input.time_limit_minutes,
  };
  db.assignments.push(assignment);

  if (input.kind === "quiz" && input.questions?.length) {
    db.quizQuestions[assignment.id] = input.questions.map((q, i) => ({
      id: `${assignment.id}-q${i}`,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      marks: q.marks,
    }));
  }
  return { ...assignment };
}

export async function deleteAssignment(
  scope: Scope,
  assignmentId: string
): Promise<void> {
  await apiDelay(300);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  db.assignments = db.assignments.filter((a) => a.id !== assignmentId);
  db.submissions = db.submissions.filter((s) => s.assignment_id !== assignmentId);
  delete db.quizQuestions[assignmentId];
}

```


## `lib/api/attendance.ts`

```ts
import { apiDelay } from "./client";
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
  const enr = db.enrollments.find(
    (e) => e.batch_id === batchId && e.student_id === scope.userId
  );
  return enr?.attendance_pct ?? 0;
}

```


## `lib/api/auth.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Session } from "@/lib/auth/session";
import { Profile } from "@/lib/types";

// Mirrors the future Supabase auth service. getSessionProfile() currently
// reads the httpOnly mock cookie via /api/session; login/logout call the mock
// route handlers that set/clear fl_session.

export async function getSessionProfile(): Promise<{
  user: Session;
  profile: Profile;
} | null> {
  await apiDelay(120);
  try {
    const res = await fetch("/api/session", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return { user: data.user, profile: data.profile };
  } catch {
    return null;
  }
}

export async function login(payload: {
  role: "student" | "instructor" | "admin";
  email: string;
  password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await apiDelay(350);
  const res = await fetch("/api/mock-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error ?? "Email or password is incorrect." };
  }
  return { ok: true };
}

export async function logout(): Promise<void> {
  await apiDelay(120);
  await fetch("/api/mock-logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
}

```


## `lib/api/batches.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { Batch, Enrollment, Profile } from "@/lib/types";
import { NewBatchInput } from "@/lib/validation/schemas";

export async function listBatches(scope: Scope): Promise<Batch[]> {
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

```


## `lib/api/certificates.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Certificate } from "@/lib/types";

export async function listCertificates(scope: Scope): Promise<Certificate[]> {
  await apiDelay(120);
  if (scope.role === "student") {
    return db.certificates
      .filter((c) => c.student_id === scope.userId)
      .map((c) => ({ ...c }));
  }
  if (scope.role === "instructor") {
    const courseIds = new Set(
      db.courses
        .filter((c) => c.instructor_id === scope.userId || c.created_by === scope.userId)
        .map((c) => c.id)
    );
    const batchIds = new Set(
      db.batches.filter((b) => b.instructor_id === scope.userId).map((b) => b.id)
    );
    return db.certificates.filter(
      (c) =>
        c.instructor_name &&
        (courseIds.size > 0 || batchIds.size > 0) &&
        db.profiles.some(
          (p) =>
            p.full_name === c.student_name &&
            db.enrollments.some(
              (e) =>
                e.student_id === p.id &&
                (courseIds.has(e.course_id) || batchIds.has(e.batch_id))
            )
        )
    );
  }
  return db.certificates.map((c) => ({ ...c }));
}

// Public directory used by the verify widget sample chips — exposes ONLY the
// certificate code, nothing else.
export async function listPublicCertificateCodes(): Promise<string[]> {
  await apiDelay(120);
  return db.certificates.map((c) => c.certificate_code);
}

// Public verification — no scope, intentionally exposes only safe fields.
export async function verifyCertificate(code: string): Promise<Certificate | null> {
  await apiDelay(250);
  const cleaned = code.trim().toUpperCase();
  if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) return null;
  const cert = db.certificates.find(
    (c) => c.certificate_code.toUpperCase() === cleaned
  );
  return cert ? { ...cert } : null;
}

```


## `lib/api/client.ts`

```ts
"use client";

// Central fetch wrapper for the future real API.
// - attaches cookies automatically (session cookie is httpOnly)
// - 401 → clears session and redirects to /login
// - 403 → redirects to /unauthorized
// - surfaces a toast on failure via the registered toast handler

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

type ToastFn = (title: string, tone?: "mint" | "electric" | "rose") => void;

let toastHandler: ToastFn | null = null;

export function registerToastHandler(fn: ToastFn | null) {
  toastHandler = fn;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { toastOnError?: boolean }
): Promise<T> {
  const { toastOnError = true, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) },
      ...rest,
    });
  } catch {
    if (toastOnError) toastHandler?.("Network error. Check your connection.", "rose");
    throw new ApiError("Network error", 0);
  }

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new ApiError("Unauthenticated", 401);
  }
  if (res.status === 403) {
    if (typeof window !== "undefined") {
      window.location.href = "/unauthorized";
    }
    throw new ApiError("Forbidden", 403);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    if (toastOnError) toastHandler?.(message, "rose");
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}

export function apiDelay(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

```


## `lib/api/courses.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { Course, Module } from "@/lib/types";

export async function listCourses(scope: Scope): Promise<Course[]> {
  await apiDelay();
  if (scope.role === "admin") return [...db.courses];
  if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).courseIds);
    return db.courses.filter((c) => ids.has(c.id) || c.created_by === scope.userId);
  }
  // Students only see published courses they are enrolled in.
  const courseIds = new Set(
    db.enrollments.filter((e) => e.student_id === scope.userId).map((e) => e.course_id)
  );
  return db.courses.filter(
    (c) => courseIds.has(c.id) && c.status === "Published"
  );
}

export async function listAllCoursesForPicker(scope: Scope): Promise<Course[]> {
  await apiDelay(120);
  if (scope.role === "admin") return [...db.courses];
  return db.courses.filter((c) => c.status === "Published");
}

export async function toggleCourseStatus(
  scope: Scope,
  courseId: string
): Promise<Course> {
  await apiDelay(300);
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "instructor") {
    if (course.instructor_id !== scope.userId && course.created_by !== scope.userId) {
      throw new Error("Forbidden");
    }
  } else if (scope.role !== "admin") {
    throw new Error("Forbidden");
  }
  course.status = course.status === "Published" ? "Draft" : "Published";
  return { ...course };
}

export async function assignCourseInstructor(
  scope: Scope,
  courseId: string,
  instructorId: string
): Promise<Course> {
  await apiDelay(300);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  course.instructor_id = instructorId;
  return { ...course };
}

export async function updateCourse(
  scope: Scope,
  courseId: string,
  patch: {
    title?: string;
    description?: string;
    duration_label?: string;
    fee_pkr?: number;
    instalments_count?: number;
    thumbnail_url?: string;
    status?: Course["status"];
  }
): Promise<Course> {
  await apiDelay(350);
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "instructor") {
    if (course.instructor_id !== scope.userId && course.created_by !== scope.userId) {
      throw new Error("Forbidden");
    }
  } else if (scope.role !== "admin") {
    throw new Error("Forbidden");
  }
  Object.assign(course, patch);
  return { ...course };
}

export async function createCourse(
  scope: Scope,
  input: {
    title: string;
    category: Course["category"];
    description: string;
    duration_label: string;
    fee_pkr: number;
    instalments_count: number;
    thumbnail_url?: string;
  }
): Promise<Course> {
  await apiDelay(450);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  const course: Course = {
    id: `course-${Date.now().toString(36)}`,
    slug: input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    title: input.title,
    category: input.category,
    tag: "New",
    description: input.description,
    duration_label: input.duration_label,
    modules_count: 0,
    projects_count: 0,
    fee_pkr: input.fee_pkr,
    instalments_count: input.instalments_count,
    next_batch_date: "05 Jan 2027",
    seats_left: 30,
    status: "Draft",
    instructor_id: scope.userId,
    illustration: "laptop",
    topics: [],
    schedule_summary: "To be scheduled",
    thumbnail_url: input.thumbnail_url,
    created_by: scope.userId,
  };
  db.courses.push(course);
  db.modules.push({
    id: `mod-${Date.now().toString(36)}`,
    course_id: course.id,
    title: "Module 01 · Getting started",
    order_index: 1,
  });
  course.modules_count = 1;
  return { ...course };
}

export async function listModulesForCourse(
  scope: Scope,
  courseId: string
): Promise<Module[]> {
  await apiDelay(120);
  return db.modules
    .filter((m) => m.course_id === courseId)
    .sort((a, b) => a.order_index - b.order_index)
    .map((m) => ({ ...m }));
}

```


## `lib/api/fees.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Payment } from "@/lib/types";

export async function listPayments(scope: Scope): Promise<Payment[]> {
  await apiDelay();
  if (scope.role === "admin") return [...db.payments];
  if (scope.role === "instructor") {
    // Instructors never see fee data.
    return [];
  }
  return db.payments.filter((p) => p.student_id === scope.userId);
}

export async function recordPayment(
  scope: Scope,
  paymentId: string,
  amountPkr: number
): Promise<Payment> {
  await apiDelay(400);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) throw new Error("Payment account not found.");
  const applied = Math.min(payment.due_pkr, amountPkr);
  payment.paid_pkr += applied;
  payment.due_pkr = Math.max(0, payment.due_pkr - applied);
  payment.paid_at = "11 Dec 2026";
  payment.status = payment.due_pkr === 0 ? "Paid" : "Installment plan";
  return { ...payment };
}

export async function pendingDuesTotal(scope: Scope): Promise<number> {
  const payments = await listPayments(scope);
  return payments.reduce((sum, p) => sum + p.due_pkr, 0);
}

```


## `lib/api/lessons.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, canViewLesson, instructorScope } from "./scope";
import { Lesson, LessonResource } from "@/lib/types";
import { LessonFormInput } from "@/lib/validation/lessons";
import { validateFile } from "@/lib/validation/common";

// Object URLs for uploaded lesson videos live for the session (mock upload).
// The real backend will return a storage URL with the same shape.
export const lessonVideoUrls = new Map<string, string>();

function assertCanEditCourse(scope: Scope, courseId: string) {
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "admin") return course;
  if (
    scope.role === "instructor" &&
    (course.instructor_id === scope.userId || course.created_by === scope.userId)
  ) {
    return course;
  }
  throw new Error("Forbidden");
}

export async function listLessons(
  scope: Scope,
  courseId?: string
): Promise<Lesson[]> {
  await apiDelay(120);
  let lessons = [...db.lessons];
  if (courseId) lessons = lessons.filter((l) => l.course_id === courseId);
  if (scope.role === "student") {
    const courseIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.course_id)
    );
    lessons = lessons.filter(
      (l) =>
        l.status === "Published" &&
        courseIds.has(l.course_id) &&
        db.courses.find((c) => c.id === l.course_id)?.status === "Published"
    );
  } else if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).courseIds);
    lessons = lessons.filter((l) => ids.has(l.course_id));
  }
  return lessons
    .sort((a, b) => a.order_index - b.order_index)
    .map((l) => ({ ...l, resources: l.resources.map((r) => ({ ...r })) }));
}

// Returns ALL lessons of a course the viewer may see the shell of — including
// Draft lessons — so the UI can render locked rows. Callers must check
// lesson.status/enrollment before allowing playback.
export async function listCourseLessonsForViewer(
  scope: Scope,
  courseId: string
): Promise<Lesson[]> {
  await apiDelay(120);
  let enrolled = false;
  if (scope.role === "admin") enrolled = true;
  else if (scope.role === "instructor") {
    enrolled = instructorScope(scope).courseIds.includes(courseId);
  } else {
    enrolled = db.enrollments.some(
      (e) => e.student_id === scope.userId && e.course_id === courseId
    );
  }
  if (!enrolled) return [];
  return db.lessons
    .filter((l) => l.course_id === courseId)
    .sort((a, b) => a.order_index - b.order_index)
    .map((l) => ({ ...l, resources: l.resources.map((r) => ({ ...r })) }));
}

export async function getLessonForStudent(
  scope: Scope,
  lessonId: string
): Promise<Lesson | null> {
  await apiDelay(120);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  if (!canViewLesson(scope, lesson)) return null;
  return { ...lesson, resources: lesson.resources.map((r) => ({ ...r })) };
}

export async function createLesson(
  scope: Scope,
  input: LessonFormInput & { module_id: string; course_id: string }
): Promise<Lesson> {
  await apiDelay(400);
  assertCanEditCourse(scope, input.course_id);
  const courseLessons = db.lessons.filter((l) => l.course_id === input.course_id);
  const nextNum =
    courseLessons.reduce((max, l) => Math.max(max, l.lesson_number), 0) + 1;
  const lesson: Lesson = {
    id: `lesson-${Date.now().toString(36)}`,
    module_id: input.module_id,
    course_id: input.course_id,
    lesson_number: nextNum,
    title: input.title,
    type: input.type,
    duration: input.duration || "30 min",
    order_index: courseLessons.length + 1,
    video_source: input.video_source === "url" ? "url" : input.type === "Video" ? "file" : "none",
    video_url: input.video_url,
    overview: input.overview ?? "",
    due_label: "Upcoming",
    status: input.status,
    resources: [],
  };
  db.lessons.push(lesson);
  return { ...lesson };
}

export async function updateLesson(
  scope: Scope,
  lessonId: string,
  patch: Partial<Lesson>
): Promise<Lesson> {
  await apiDelay(300);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  assertCanEditCourse(scope, lesson.course_id);
  Object.assign(lesson, patch);
  return { ...lesson };
}

export async function deleteLesson(scope: Scope, lessonId: string): Promise<void> {
  await apiDelay(300);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  db.lessons = db.lessons.filter((l) => l.id !== lessonId);
  // Renumber remaining lessons in the course
  db.lessons
    .filter((l) => l.course_id === lesson.course_id)
    .sort((a, b) => a.order_index - b.order_index)
    .forEach((l, i) => {
      l.order_index = i + 1;
      l.lesson_number = i + 1;
    });
}

export async function uploadLessonVideo(
  scope: Scope,
  lessonId: string,
  file: File
): Promise<Lesson> {
  await apiDelay(400);
  const check = validateFile(file, "video");
  if (!check.ok) throw new Error(check.error);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  assertCanEditCourse(scope, lesson.course_id);
  const url = URL.createObjectURL(file);
  lessonVideoUrls.set(lessonId, url);
  lesson.video_source = "file";
  lesson.video_url = url;
  return { ...lesson };
}

export async function moveLesson(
  scope: Scope,
  lessonId: string,
  targetIndex: number
): Promise<void> {
  await apiDelay(200);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  const siblings = db.lessons
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const from = siblings.findIndex((l) => l.id === lessonId);
  if (from === -1) return;
  const clamped = Math.max(0, Math.min(siblings.length - 1, targetIndex));
  const [moved] = siblings.splice(from, 1);
  siblings.splice(clamped, 0, moved);
  siblings.forEach((l, i) => {
    l.order_index = i + 1;
    l.lesson_number = i + 1;
  });
}

export async function reorderLesson(
  scope: Scope,
  lessonId: string,
  direction: "up" | "down"
): Promise<void> {
  await apiDelay(200);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  const siblings = db.lessons
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((l) => l.id === lessonId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  const tmp = siblings[idx].order_index;
  siblings[idx].order_index = siblings[swapIdx].order_index;
  siblings[swapIdx].order_index = tmp;
  siblings.sort((a, b) => a.order_index - b.order_index).forEach((l, i) => {
    l.lesson_number = i + 1;
  });
}

```


## `lib/api/messages.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Message, Profile } from "@/lib/types";

// A user only sees conversations they are part of: direct threads where they
// are sender/recipient, and batch threads for batches they belong to (or teach).
export async function listMessages(scope: Scope): Promise<Message[]> {
  await apiDelay(120);
  let batchIds: string[] = [];
  if (scope.role === "student") {
    batchIds = studentScope(scope).batchIds;
  } else if (scope.role === "instructor") {
    batchIds = instructorScope(scope).batchIds;
  } else {
    batchIds = db.batches.map((b) => b.id);
  }

  return db.messages
    .filter((m) => {
      if (m.batch_id) return batchIds.includes(m.batch_id);
      return (
        m.sender_id === scope.userId || m.recipient_id === scope.userId
      );
    })
    .map((m) => ({ ...m }));
}

export async function listMessagePeers(scope: Scope): Promise<Profile[]> {
  await apiDelay(120);
  if (scope.role === "student") {
    // Students talk to their instructors and admins.
    return db.profiles.filter(
      (p) =>
        p.id !== scope.userId &&
        (p.role === "instructor" || p.role === "admin")
    );
  }
  if (scope.role === "instructor") {
    // Instructors talk to students in their batches plus admins.
    const s = instructorScope(scope);
    const studentIds = new Set(s.studentIds);
    return db.profiles.filter(
      (p) =>
        p.id !== scope.userId &&
        (studentIds.has(p.id) || p.role === "admin")
    );
  }
  return db.profiles.filter((p) => p.id !== scope.userId);
}

export async function sendMessage(
  scope: Scope,
  threadId: string,
  body: string,
  options?: { batch_id?: string; recipient_id?: string }
): Promise<Message> {
  await apiDelay(250);
  const msg: Message = {
    id: `msg-${Date.now().toString(36)}`,
    thread_id: threadId,
    sender_id: scope.userId,
    recipient_id: options?.recipient_id,
    batch_id: options?.batch_id,
    body,
    sent_at: "Just now",
    is_unread: false,
  };
  db.messages.push(msg);
  return { ...msg };
}

```


## `lib/api/mock-db.ts`

```ts
// In-memory mock database. This is the ONLY place mock rows live; every
// /lib/api/* service reads and writes through `db` with a fake network delay.
// When the Express API / Supabase backend lands, services swap their bodies
// for fetch calls against /lib/api/client.ts — signatures stay identical.

import {
  ASSIGNMENTS,
  BATCHES,
  CERTIFICATES,
  COURSES,
  ENROLLMENTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_LESSON_PROGRESS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_SUBMISSIONS,
  LESSONS,
  MODULES,
  PROFILES,
  SCHEDULE_EVENTS,
} from "../mock-data";
import {
  Announcement,
  Assignment,
  AttendanceRecord,
  AttendanceSession,
  Batch,
  Certificate,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Message,
  Module,
  NotificationItem,
  Payment,
  Profile,
  QuizQuestion,
  ScheduleEvent,
  Submission,
} from "../types";

const ATTENDANCE_DATES = [
  "01 Dec 2026",
  "04 Dec 2026",
  "07 Dec 2026",
  "09 Dec 2026",
  "11 Dec 2026",
  "13 Dec 2026",
];

function seedAttendance(): AttendanceRecord[] {
  return INITIAL_ATTENDANCE.map((rec) => ({
    batch_id: rec.batch_id,
    student_id: rec.student_id,
    sessions: rec.sessions.map(
      (present, i): AttendanceSession => ({
        date: ATTENDANCE_DATES[i] ?? `Session ${i + 1}`,
        status: present ? "present" : "absent",
      })
    ),
  }));
}

function seedLessons(): Lesson[] {
  return LESSONS.map((l) => ({
    ...l,
    resources: l.resources.map((r) => ({ ...r })),
    video_source: l.video_url.startsWith("http") ? "url" : "none",
    status: "Published" as const,
  }));
}

function seedAssignments(): Assignment[] {
  return ASSIGNMENTS.map((a) => ({
    ...a,
    kind: "assignment" as const,
    module_id: undefined,
    pass_mark: Math.round(a.max_score * 0.5),
    required_for_certificate: a.id === "asg-1",
    submission_type: "both" as const,
  }));
}

export const db = {
  profiles: PROFILES.map((p) => ({ ...p })),
  courses: COURSES.map((c) => ({ ...c })),
  batches: BATCHES.map((b) => ({ ...b, capacity: 30 })),
  enrollments: ENROLLMENTS.map((e) => ({ ...e })),
  modules: MODULES.map((m) => ({ ...m })),
  lessons: seedLessons(),
  lessonProgress: INITIAL_LESSON_PROGRESS.map((p) => ({ ...p })),
  assignments: seedAssignments(),
  quizQuestions: [] as unknown as Record<string, QuizQuestion[]>,
  submissions: INITIAL_SUBMISSIONS.map((s) => ({ ...s })),
  payments: INITIAL_PAYMENTS.map((p) => ({ ...p })),
  announcements: INITIAL_ANNOUNCEMENTS.map((a) => ({ ...a })),
  announcementReads: [] as { announcement_id: string; user_id: string; read_at: string }[],
  messages: INITIAL_MESSAGES.map((m) => ({ ...m })),
  certificates: CERTIFICATES.map((c) => ({ ...c })),
  scheduleEvents: SCHEDULE_EVENTS.map((e) => ({ ...e })),
  attendance: seedAttendance(),
  notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
};

export type DB = typeof db;
export type { Profile, Course, Batch, Enrollment, Module, Lesson, LessonProgress, Assignment, Submission, Payment, Announcement, Message, Certificate, ScheduleEvent, NotificationItem, AttendanceRecord, QuizQuestion };

```


## `lib/api/modules.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Module } from "@/lib/types";

function assertCanEditCourse(scope: Scope, courseId: string) {
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "admin") return course;
  if (
    scope.role === "instructor" &&
    (course.instructor_id === scope.userId || course.created_by === scope.userId)
  ) {
    return course;
  }
  throw new Error("Forbidden");
}

export async function listModules(scope: Scope): Promise<Module[]> {
  await apiDelay(120);
  const courseIds = new Set(
    scope.role === "admin"
      ? db.courses.map((c) => c.id)
      : scope.role === "instructor"
      ? db.courses
          .filter(
            (c) => c.instructor_id === scope.userId || c.created_by === scope.userId
          )
          .map((c) => c.id)
      : db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.course_id)
  );
  return db.modules
    .filter((m) => courseIds.has(m.course_id))
    .sort((a, b) => a.order_index - b.order_index)
    .map((m) => ({ ...m }));
}

export async function createModule(
  scope: Scope,
  courseId: string,
  title: string
): Promise<Module> {
  await apiDelay(300);
  const course = assertCanEditCourse(scope, courseId);
  const order =
    db.modules
      .filter((m) => m.course_id === courseId)
      .reduce((max, m) => Math.max(max, m.order_index), 0) + 1;
  const mod: Module = {
    id: `mod-${Date.now().toString(36)}`,
    course_id: courseId,
    title,
    order_index: order,
  };
  db.modules.push(mod);
  course.modules_count = db.modules.filter((m) => m.course_id === courseId).length;
  return { ...mod };
}

export async function renameModule(
  scope: Scope,
  moduleId: string,
  title: string
): Promise<Module> {
  await apiDelay(250);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) throw new Error("Module not found.");
  assertCanEditCourse(scope, mod.course_id);
  mod.title = title;
  return { ...mod };
}

export async function deleteModule(
  scope: Scope,
  moduleId: string
): Promise<void> {
  await apiDelay(350);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  const course = assertCanEditCourse(scope, mod.course_id);
  // Move lessons to no module? Block delete when lessons exist — safer.
  const lessonCount = db.lessons.filter((l) => l.module_id === moduleId).length;
  if (lessonCount > 0) {
    throw new Error(
      `Module has ${lessonCount} lesson${lessonCount === 1 ? "" : "s"}. Move or delete them first.`
    );
  }
  db.modules = db.modules.filter((m) => m.id !== moduleId);
  db.modules
    .filter((m) => m.course_id === mod.course_id)
    .sort((a, b) => a.order_index - b.order_index)
    .forEach((m, i) => (m.order_index = i + 1));
  course.modules_count = db.modules.filter(
    (m) => m.course_id === mod.course_id
  ).length;
}

export async function reorderModule(
  scope: Scope,
  moduleId: string,
  direction: "up" | "down"
): Promise<void> {
  await apiDelay(200);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  assertCanEditCourse(scope, mod.course_id);
  const siblings = db.modules
    .filter((m) => m.course_id === mod.course_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((m) => m.id === moduleId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  const tmp = siblings[idx].order_index;
  siblings[idx].order_index = siblings[swapIdx].order_index;
  siblings[swapIdx].order_index = tmp;
}

```


## `lib/api/progress.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Enrollment, LessonProgress } from "@/lib/types";

export async function listLessonProgress(
  scope: Scope
): Promise<LessonProgress[]> {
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

```


## `lib/api/resources.ts`

```ts
import { apiDelay } from "./client";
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
};

export async function attachResource(
  scope: Scope,
  lessonId: string,
  input: ResourceInput
): Promise<LessonResource> {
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
  await apiDelay(250);
  const lesson = assertCanEditLesson(scope, lessonId);
  lesson.resources = lesson.resources.filter((r) => r.id !== resourceId);
}

```


## `lib/api/scope.ts`

```ts
import { Role } from "@/lib/types";
import { db } from "./mock-db";

export type Scope = { role: Role; userId: string };

// Mirrors the RLS rules the backend will enforce:
// - student: only own enrollments/progress/submissions/grades/payments/certs,
//   and only Published lessons of enrolled courses/batches
// - instructor: only batches/courses assigned to them + those students' work
// - admin: everything
export function studentScope(scope: Scope) {
  return {
    enrollments: db.enrollments.filter((e) => e.student_id === scope.userId),
    batchIds: [
      ...Array.from(new Set(
        db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.batch_id)
      )),
    ],
    courseIds: [
      ...Array.from(new Set(
        db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.course_id)
      )),
    ],
  };
}

export function instructorScope(scope: Scope) {
  const batchIds = db.batches
    .filter((b) => b.instructor_id === scope.userId)
    .map((b) => b.id);
  const courseIds = db.courses
    .filter((c) => c.instructor_id === scope.userId || c.created_by === scope.userId)
    .map((c) => c.id);
  const studentIds = db.enrollments
    .filter((e) => batchIds.includes(e.batch_id) || courseIds.includes(e.course_id))
    .map((e) => e.student_id);
  return { batchIds, courseIds, studentIds: Array.from(new Set(studentIds)) };
}

export function isStudentEnrolled(scope: Scope, courseId: string): boolean {
  if (scope.role === "admin") return true;
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    return s.courseIds.includes(courseId) || s.batchIds.length > 0;
  }
  return studentScope(scope).courseIds.includes(courseId);
}

export function canViewLesson(scope: Scope, lesson: { course_id: string; status: "Draft" | "Published" }): boolean {
  if (scope.role === "admin" || scope.role === "instructor") {
    if (scope.role === "instructor") {
      const s = instructorScope(scope);
      return s.courseIds.includes(lesson.course_id);
    }
    return true;
  }
  return lesson.status === "Published" && isStudentEnrolled(scope, lesson.course_id);
}

```


## `lib/api/students.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Profile } from "@/lib/types";
import { RegisterStudentInput } from "@/lib/validation/schemas";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = ["#2F5BFF", "#E0435E", "#C99A00", "#1F9D55", "#63CFF2"];

export async function listStudents(scope: Scope): Promise<Profile[]> {
  await apiDelay();
  if (scope.role === "student") {
    return db.profiles.filter((p) => p.id === scope.userId);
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
    return db.profiles.filter((p) => studentIds.has(p.id));
  }
  return db.profiles.filter((p) => p.role === "student");
}

export async function listAllProfiles(scope: Scope): Promise<Profile[]> {
  await apiDelay();
  if (scope.role === "student") return db.profiles.filter((p) => p.id === scope.userId);
  if (scope.role === "instructor") {
    return db.profiles.filter(
      (p) =>
        p.role === "instructor" &&
        p.id === scope.userId || p.role === "student"
    );
  }
  return [...db.profiles];
}

export async function updateProfile(
  scope: Scope,
  input: { full_name: string; phone: string; city?: string }
): Promise<Profile> {
  await apiDelay(300);
  const profile = db.profiles.find((p) => p.id === scope.userId);
  if (!profile) throw new Error("Profile not found.");
  profile.full_name = input.full_name;
  profile.phone = input.phone;
  if (input.city) profile.city = input.city;
  profile.avatar_initials = initials(input.full_name);
  return { ...profile };
}

export async function registerStudent(
  scope: Scope,
  input: RegisterStudentInput
): Promise<Profile> {
  await apiDelay(450);
  if (scope.role !== "admin") throw new Error("Forbidden");

  const course = db.courses.find((c) => c.id === input.course_id);
  const batch = db.batches.find((b) => b.id === input.batch_id);
  if (!course || !batch) throw new Error("Course or batch not found.");

  const id = `prof-${Date.now().toString(36)}`;
  const profile: Profile = {
    id,
    full_name: input.full_name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    role: "student",
    avatar_initials: initials(input.full_name),
    avatar_color: AVATAR_COLORS[db.profiles.length % AVATAR_COLORS.length],
    city: "Lahore",
    joined_at: "11 Dec 2026",
  };
  db.profiles.push(profile);

  const lessonsTotal = db.lessons.filter((l) => l.course_id === course.id).length || 24;
  db.enrollments.push({
    id: `enr-${Date.now().toString(36)}`,
    student_id: id,
    batch_id: batch.id,
    course_id: course.id,
    enrolled_at: "11 Dec 2026",
    progress_pct: 0,
    lessons_completed: 0,
    lessons_total: lessonsTotal,
    level: "Beginner",
    attendance_pct: 0,
  });
  batch.student_count += 1;

  const totalFee = course.fee_pkr;
  const paidFirst = Math.min(input.first_payment_pkr, totalFee);
  const due = Math.max(0, totalFee - paidFirst);
  db.payments.push({
    id: `pay-${Date.now().toString(36)}`,
    receipt_no: `FGL-R-${1183 + db.payments.length}`,
    student_id: id,
    batch_id: batch.id,
    instalment_label:
      input.fee_plan === "full"
        ? "Full fee"
        : `Instalment plan (${input.instalments_count}x)`,
    amount_pkr: totalFee,
    paid_pkr: paidFirst,
    due_pkr: due,
    due_date: "20 Dec 2026",
    paid_at: paidFirst > 0 ? "11 Dec 2026" : undefined,
    status: due === 0 ? "Paid" : input.fee_plan === "pending" ? "Pending dues" : "Installment plan",
  });

  // Seed an empty attendance row so the student appears on the batch grid.
  const dates = ["01 Dec 2026", "04 Dec 2026", "07 Dec 2026", "09 Dec 2026", "11 Dec 2026", "13 Dec 2026"];
  db.attendance.push({
    batch_id: batch.id,
    student_id: id,
    sessions: dates.map((date) => ({ date, status: "unmarked" as const })),
  });

  return profile;
}

```


## `lib/api/submissions.ts`

```ts
import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Submission } from "@/lib/types";

function canGrade(scope: Scope, submission: Submission): boolean {
  if (scope.role === "admin") return true;
  if (scope.role !== "instructor") return false;
  const asg = db.assignments.find((a) => a.id === submission.assignment_id);
  if (!asg) return false;
  const course = db.courses.find((c) => c.id === asg.course_id);
  return (
    course?.instructor_id === scope.userId ||
    course?.created_by === scope.userId ||
    db.batches.some(
      (b) => b.id === asg.batch_id && b.instructor_id === scope.userId
    )
  );
}

export async function listSubmissions(scope: Scope): Promise<Submission[]> {
  await apiDelay(120);
  if (scope.role === "student") {
    return db.submissions
      .filter((s) => s.student_id === scope.userId)
      .map((s) => ({ ...s }));
  }
  if (scope.role === "instructor") {
    return db.submissions.filter((s) => canGrade(scope, s));
  }
  return db.submissions.map((s) => ({ ...s }));
}

export async function submitAssignment(
  scope: Scope,
  assignmentId: string,
  payload: { github_url?: string; file_name?: string; answers?: Record<string, number> }
): Promise<Submission> {
  await apiDelay(400);
  if (scope.role !== "student") throw new Error("Forbidden");
  const asg = db.assignments.find((a) => a.id === assignmentId);
  if (!asg) throw new Error("Assignment not found.");
  const enrolled = db.enrollments.some(
    (e) => e.student_id === scope.userId && e.course_id === asg.course_id
  );
  if (!enrolled) throw new Error("Not enrolled in this course.");

  const existing = db.submissions.find(
    (s) => s.assignment_id === assignmentId && s.student_id === scope.userId
  );
  if (existing) {
    existing.status = "submitted";
    existing.github_url = payload.github_url;
    existing.file_name = payload.file_name;
    existing.answers = payload.answers;
    existing.submitted_at = "11 Dec 2026 · Just now";
    return { ...existing };
  }
  const sub: Submission = {
    id: `sub-${Date.now().toString(36)}`,
    assignment_id: assignmentId,
    student_id: scope.userId,
    status: "submitted",
    github_url: payload.github_url,
    file_name: payload.file_name,
    answers: payload.answers,
    submitted_at: "11 Dec 2026 · Just now",
  };
  db.submissions.push(sub);
  return { ...sub };
}

export async function gradeSubmission(
  scope: Scope,
  submissionId: string,
  score: number,
  feedback: string
): Promise<Submission> {
  await apiDelay(350);
  const sub = db.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error("Submission not found.");
  if (!canGrade(scope, sub)) throw new Error("Forbidden");
  const asg = db.assignments.find((a) => a.id === sub.assignment_id);
  if (asg && score > asg.max_score) {
    throw new Error(`Score cannot exceed ${asg.max_score} marks.`);
  }
  sub.status = "graded";
  sub.score = score;
  sub.feedback = feedback;
  return { ...sub };
}

```


## `lib/auth/demo.ts`

```ts
import { Role } from "@/lib/types";

// Demo credentials mirrored by /api/mock-login. Removed when real auth lands.
export const DEMO_CREDENTIALS: Record<
  Role,
  { email: string; password: string }
> = {
  student: {
    email: "hamza.rauf@forgeline.edu.pk",
    password: "batch04-student",
  },
  instructor: {
    email: "ayesha.tariq@forgeline.edu.pk",
    password: "mentor-forgeline",
  },
  admin: {
    email: "bilal.ahmed@forgeline.edu.pk",
    password: "admin-lahore",
  },
};

```


## `lib/auth/permissions.ts`

```ts
import { Role } from "@/lib/types";

// Central permission map. UI guards use this to hide actions a role cannot
// perform; the real backend must enforce the same rules via RLS/API checks.

export type Permission =
  | "student:register"
  | "student:view-all"
  | "batch:create"
  | "batch:manage"
  | "attendance:mark"
  | "fee:record"
  | "fee:view-all"
  | "course:create"
  | "course:publish"
  | "course:assign-instructor"
  | "lesson:edit"
  | "module:manage"
  | "resource:attach"
  | "assignment:create"
  | "quiz:create"
  | "submission:grade"
  | "announcement:post"
  | "announcement:post-any-batch"
  | "certificate:view-own"
  | "certificate:view-all"
  | "message:send"
  | "analytics:view"
  | "profile:edit-own"
  | "receipt:download";

const ALL: Permission[] = [
  "student:register",
  "student:view-all",
  "batch:create",
  "batch:manage",
  "attendance:mark",
  "fee:record",
  "fee:view-all",
  "course:create",
  "course:publish",
  "course:assign-instructor",
  "lesson:edit",
  "module:manage",
  "resource:attach",
  "assignment:create",
  "quiz:create",
  "submission:grade",
  "announcement:post",
  "announcement:post-any-batch",
  "certificate:view-own",
  "certificate:view-all",
  "message:send",
  "analytics:view",
  "profile:edit-own",
  "receipt:download",
];

const INSTRUCTOR: Permission[] = [
  "course:create",
  "lesson:edit",
  "module:manage",
  "resource:attach",
  "assignment:create",
  "quiz:create",
  "submission:grade",
  "announcement:post",
  "message:send",
  "profile:edit-own",
  "analytics:view",
];

const STUDENT: Permission[] = [
  "certificate:view-own",
  "message:send",
  "profile:edit-own",
];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  admin: new Set(ALL),
  instructor: new Set(INSTRUCTOR),
  student: new Set(STUDENT),
};

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  instructor: "/instructor",
  student: "/student",
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

// Sidebar navigation is generated from this map so a role never sees links
// it cannot open.
export type NavSpec = {
  permission: Permission;
  href: string;
  label: string;
};

export const NAV_BY_ROLE: Record<Role, NavSpec[]> = {
  admin: [
    { permission: "analytics:view", href: "/admin", label: "Dashboard" },
    { permission: "student:view-all", href: "/admin/students", label: "Students" },
    { permission: "batch:manage", href: "/admin/batches", label: "Batches" },
    { permission: "fee:record", href: "/admin/fees", label: "Fees" },
    { permission: "course:create", href: "/admin/courses", label: "Courses" },
    { permission: "announcement:post-any-batch", href: "/admin/announcements", label: "Announcements" },
    { permission: "message:send", href: "/admin/messages", label: "Messages" },
  ],
  instructor: [
    { permission: "analytics:view", href: "/instructor", label: "Dashboard" },
    { permission: "course:create", href: "/instructor/courses", label: "Courses" },
    { permission: "assignment:create", href: "/instructor/assignments", label: "Assignments" },
    { permission: "submission:grade", href: "/instructor/grading", label: "Grading" },
    { permission: "announcement:post", href: "/instructor/announcements", label: "Announcements" },
    { permission: "message:send", href: "/instructor/messages", label: "Messages" },
  ],
  student: [
    { permission: "analytics:view", href: "/student", label: "Dashboard" },
    { permission: "analytics:view", href: "/student/classes", label: "My Classes" },
    { permission: "analytics:view", href: "/student/schedule", label: "Schedule" },
    { permission: "analytics:view", href: "/student/assignments", label: "Assignments" },
    { permission: "message:send", href: "/student/messages", label: "Messages" },
    { permission: "certificate:view-own", href: "/student/certificate", label: "Certificate" },
    { permission: "profile:edit-own", href: "/student/settings", label: "Profile" },
  ],
};

```


## `lib/auth/session.ts`

```ts
// Mock session helpers. The real Supabase session will replace this module;
// pages only depend on the Session shape exported here.
//
// NOTE: fl_session is set as an httpOnly cookie by /api/mock-login so the
// browser JS cannot read or forge it. Middleware verifies the signature.
// This file must stay runtime-agnostic (no Node APIs) because middleware.ts
// imports it and runs on the edge runtime.

export type SessionRole = "admin" | "instructor" | "student";

export type Session = {
  userId: string;
  role: SessionRole;
  name: string;
  email: string;
  exp: number; // epoch ms
};

export const SESSION_COOKIE = "fl_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8h mock session

// Demo-only signature secret. NOT a real credential — replaced by Supabase JWT
// verification when the backend lands.
const MOCK_SECRET = "forgeline-academy-mock-session-v1";

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function b64urlEncode(input: string): string {
  // UTF-8 safe base64url
  const bytes = new TextEncoder().encode(input);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b === undefined ? 0 : b >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | (c === undefined ? 0 : c >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}

function b64urlDecode(input: string): string {
  const clean = input.replace(/=+$/, "");
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v === -1) continue;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

// Tiny non-crypto signature so the cookie looks signed. Middleware treats this
// as UX-only; real enforcement will be Supabase JWT + RLS.
function sign(payload: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const sig =
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (h1 >>> 0).toString(16).padStart(8, "0");
  // mix in the secret so the signature depends on it
  let salt = 0;
  for (let i = 0; i < MOCK_SECRET.length; i++) {
    salt = (salt * 31 + MOCK_SECRET.charCodeAt(i)) >>> 0;
  }
  return sig + salt.toString(16).padStart(8, "0");
}

export function encodeSessionCookie(
  session: Omit<Session, "exp">
): string {
  const full: Session = { ...session, exp: Date.now() + SESSION_TTL_MS };
  const payload = b64urlEncode(JSON.stringify(full));
  return `${payload}.${sign(payload)}`;
}

export function decodeSessionCookie(
  raw: string | undefined | null
): Session | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (sign(payload) !== sig) return null;
  try {
    const session = JSON.parse(b64urlDecode(payload)) as Session;
    if (!session.userId || !session.role || !session.exp) return null;
    if (session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

```


## `lib/mock-data.ts`

```ts
import {
  Announcement,
  Assignment,
  AttendanceRecord,
  Batch,
  Certificate,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Message,
  Module,
  NotificationItem,
  Payment,
  Profile,
  ScheduleEvent,
  Submission,
} from "./types";

export const PROFILES: Profile[] = [
  {
    id: "prof-hamza",
    full_name: "Hamza Rauf",
    email: "hamza.rauf@forgeline.edu.pk",
    phone: "+92 300 4189201",
    role: "student",
    avatar_initials: "HR",
    avatar_color: "#2F5BFF",
    city: "Lahore",
    joined_at: "15 Sep 2026",
  },
  {
    id: "prof-ayesha",
    full_name: "Ayesha Tariq",
    email: "ayesha.tariq@forgeline.edu.pk",
    phone: "+92 321 8840120",
    role: "instructor",
    avatar_initials: "AT",
    avatar_color: "#0E0E10",
    city: "Lahore",
    joined_at: "10 Jan 2025",
  },
  {
    id: "prof-bilal",
    full_name: "Bilal Ahmed",
    email: "bilal.ahmed@forgeline.edu.pk",
    phone: "+92 333 4491022",
    role: "admin",
    avatar_initials: "BA",
    avatar_color: "#1F9D55",
    city: "Lahore",
    joined_at: "01 Jun 2024",
  },
  {
    id: "prof-mahnoor",
    full_name: "Mahnoor Iqbal",
    email: "mahnoor.iqbal@forgeline.edu.pk",
    phone: "+92 301 7723410",
    role: "student",
    avatar_initials: "MI",
    avatar_color: "#E0435E",
    city: "Lahore",
    joined_at: "15 Sep 2026",
  },
  {
    id: "prof-usman",
    full_name: "Usman Saeed",
    email: "usman.saeed@forgeline.edu.pk",
    phone: "+92 345 9910234",
    role: "student",
    avatar_initials: "US",
    avatar_color: "#C99A00",
    city: "Lahore",
    joined_at: "01 Oct 2026",
  },
  {
    id: "prof-fatima",
    full_name: "Fatima Noor",
    email: "fatima.noor@forgeline.edu.pk",
    phone: "+92 312 6612098",
    role: "student",
    avatar_initials: "FN",
    avatar_color: "#2F5BFF",
    city: "Lahore",
    joined_at: "12 Oct 2026",
  },
  {
    id: "prof-zain",
    full_name: "Zain Malik",
    email: "zain.malik@forgeline.edu.pk",
    phone: "+92 302 5520193",
    role: "instructor",
    avatar_initials: "ZM",
    avatar_color: "#2F5BFF",
    city: "Lahore",
    joined_at: "18 Mar 2025",
  },
  {
    id: "prof-hira",
    full_name: "Hira Javed",
    email: "hira.javed@forgeline.edu.pk",
    phone: "+92 322 4401982",
    role: "instructor",
    avatar_initials: "HJ",
    avatar_color: "#E0435E",
    city: "Lahore",
    joined_at: "04 May 2025",
  },
];

export const COURSES: Course[] = [
  {
    id: "course-frontend",
    slug: "frontend-development",
    title: "Frontend Development",
    category: "Development",
    tag: "Beginner friendly",
    description:
      "Build responsive interfaces with semantic HTML, modern CSS, TypeScript, and React.",
    duration_label: "6 months",
    modules_count: 12,
    projects_count: 4,
    fee_pkr: 45000,
    instalments_count: 3,
    next_batch_date: "05 Jan 2027",
    seats_left: 9,
    status: "Published",
    instructor_id: "prof-ayesha",
    illustration: "code-blocks",
    topics: ["HTML & CSS", "JavaScript", "React", "Git"],
    schedule_summary: "Mon, Wed & Fri · 7:00 PM – 9:00 PM PKT",
  },
  {
    id: "course-mern",
    slug: "full-stack-mern",
    title: "Full Stack (MERN)",
    category: "Development",
    tag: "Weekend batch",
    description:
      "Ship production web apps with React, Node.js, Express, MongoDB, and deployment pipelines.",
    duration_label: "6 months",
    modules_count: 14,
    projects_count: 5,
    fee_pkr: 60000,
    instalments_count: 3,
    next_batch_date: "05 Jan 2027",
    seats_left: 6,
    status: "Published",
    instructor_id: "prof-ayesha",
    illustration: "laptop",
    topics: ["JavaScript", "React", "Node.js", "SQL", "Git"],
    schedule_summary: "Sat & Sun · 11:00 AM – 2:00 PM PKT",
  },
  {
    id: "course-uiux",
    slug: "ui-ux-design",
    title: "UI/UX Design",
    category: "Design",
    tag: "Beginner friendly",
    description:
      "Design clear user flows, component libraries, and clickable prototypes in Figma.",
    duration_label: "4 months",
    modules_count: 10,
    projects_count: 4,
    fee_pkr: 38000,
    instalments_count: 2,
    next_batch_date: "12 Jan 2027",
    seats_left: 11,
    status: "Published",
    instructor_id: "prof-hira",
    illustration: "pen-tool",
    topics: ["Figma", "HTML & CSS"],
    schedule_summary: "Tue & Thu · 6:30 PM – 8:30 PM PKT",
  },
  {
    id: "course-data",
    slug: "data-analytics",
    title: "Data Analytics",
    category: "Data",
    tag: "Evening batch",
    description:
      "Clean messy datasets, write analytical SQL queries, and build executive Python reports.",
    duration_label: "5 months",
    modules_count: 11,
    projects_count: 4,
    fee_pkr: 48000,
    instalments_count: 3,
    next_batch_date: "19 Jan 2027",
    seats_left: 7,
    status: "Published",
    instructor_id: "prof-zain",
    illustration: "chart-cube",
    topics: ["Python", "SQL"],
    schedule_summary: "Mon & Wed · 7:00 PM – 9:30 PM PKT",
  },
  {
    id: "course-security",
    slug: "cybersecurity-fundamentals",
    title: "Cybersecurity Fundamentals",
    category: "Security",
    tag: "Weekend batch",
    description:
      "Audit Linux servers, inspect network packets, and harden web applications against common flaws.",
    duration_label: "4 months",
    modules_count: 9,
    projects_count: 3,
    fee_pkr: 52000,
    instalments_count: 2,
    next_batch_date: "26 Jan 2027",
    seats_left: 8,
    status: "Published",
    instructor_id: "prof-zain",
    illustration: "shield",
    topics: ["Linux", "Networking", "Python"],
    schedule_summary: "Sat & Sun · 3:00 PM – 6:00 PM PKT",
  },
];

export const BATCHES: Batch[] = [
  {
    id: "batch-web-04",
    name: "Web Dev — Batch 04",
    course_id: "course-mern",
    instructor_id: "prof-ayesha",
    start_date: "15 Sep 2026",
    timing: "Mon/Wed/Fri · 7:00 PM",
    student_count: 28,
    capacity: 30,
    attendance_pct: 88,
    completion_pct: 80,
    is_active: true,
  },
  {
    id: "batch-data-02",
    name: "Data Analytics — Batch 02",
    course_id: "course-data",
    instructor_id: "prof-zain",
    start_date: "01 Oct 2026",
    timing: "Tue/Thu · 7:00 PM",
    student_count: 22,
    capacity: 30,
    attendance_pct: 84,
    completion_pct: 66,
    is_active: true,
  },
  {
    id: "batch-uiux-03",
    name: "UI/UX — Batch 03",
    course_id: "course-uiux",
    instructor_id: "prof-hira",
    start_date: "12 Oct 2026",
    timing: "Sat/Sun · 11:00 AM",
    student_count: 24,
    capacity: 30,
    attendance_pct: 91,
    completion_pct: 72,
    is_active: true,
  },
  {
    id: "batch-fe-05",
    name: "Frontend — Batch 05",
    course_id: "course-frontend",
    instructor_id: "prof-ayesha",
    start_date: "05 Nov 2026",
    timing: "Tue/Thu · 6:30 PM",
    student_count: 30,
    capacity: 30,
    attendance_pct: 85,
    completion_pct: 62,
    is_active: true,
  },
  {
    id: "batch-sec-01",
    name: "Cybersecurity — Batch 01",
    course_id: "course-security",
    instructor_id: "prof-zain",
    start_date: "20 Nov 2026",
    timing: "Sat/Sun · 3:00 PM",
    student_count: 19,
    capacity: 30,
    attendance_pct: 79,
    completion_pct: 54,
    is_active: true,
  },
];

export const ENROLLMENTS: Enrollment[] = [
  {
    id: "enr-hamza-web",
    student_id: "prof-hamza",
    batch_id: "batch-web-04",
    course_id: "course-mern",
    enrolled_at: "15 Sep 2026",
    progress_pct: 80,
    lessons_completed: 24,
    lessons_total: 30,
    level: "Intermediate",
    attendance_pct: 92,
  },
  {
    id: "enr-hamza-uiux",
    student_id: "prof-hamza",
    batch_id: "batch-uiux-03",
    course_id: "course-uiux",
    enrolled_at: "12 Oct 2026",
    progress_pct: 68,
    lessons_completed: 17,
    lessons_total: 25,
    level: "Beginner",
    attendance_pct: 86,
  },
  {
    id: "enr-hamza-data",
    student_id: "prof-hamza",
    batch_id: "batch-data-02",
    course_id: "course-data",
    enrolled_at: "01 Oct 2026",
    progress_pct: 54,
    lessons_completed: 12,
    lessons_total: 22,
    level: "Beginner",
    attendance_pct: 81,
  },
  {
    id: "enr-mahnoor-web",
    student_id: "prof-mahnoor",
    batch_id: "batch-web-04",
    course_id: "course-mern",
    enrolled_at: "15 Sep 2026",
    progress_pct: 93,
    lessons_completed: 28,
    lessons_total: 30,
    level: "Advanced",
    attendance_pct: 96,
  },
  {
    id: "enr-usman-data",
    student_id: "prof-usman",
    batch_id: "batch-data-02",
    course_id: "course-data",
    enrolled_at: "01 Oct 2026",
    progress_pct: 70,
    lessons_completed: 15,
    lessons_total: 22,
    level: "Intermediate",
    attendance_pct: 82,
  },
  {
    id: "enr-fatima-uiux",
    student_id: "prof-fatima",
    batch_id: "batch-uiux-03",
    course_id: "course-uiux",
    enrolled_at: "12 Oct 2026",
    progress_pct: 84,
    lessons_completed: 21,
    lessons_total: 25,
    level: "Intermediate",
    attendance_pct: 94,
  },
];

export const MODULES: Module[] = [
  {
    id: "mod-1",
    course_id: "course-mern",
    title: "Module 01 · React State & Custom Hooks",
    order_index: 1,
  },
  {
    id: "mod-2",
    course_id: "course-mern",
    title: "Module 02 · Node.js & Express Routing",
    order_index: 2,
  },
  {
    id: "mod-3",
    course_id: "course-mern",
    title: "Module 03 · MongoDB Aggregation & Auth",
    order_index: 3,
  },
  {
    id: "mod-fe-1",
    course_id: "course-frontend",
    title: "Module 01 · Semantic HTML & CSS Grid",
    order_index: 1,
  },
  {
    id: "mod-ui-1",
    course_id: "course-uiux",
    title: "Module 01 · Component Systems in Figma",
    order_index: 1,
  },
  {
    id: "mod-da-1",
    course_id: "course-data",
    title: "Module 01 · SQL Joins & Window Functions",
    order_index: 1,
  },
  {
    id: "mod-sec-1",
    course_id: "course-security",
    title: "Module 01 · Linux Permissions & Packet Capture",
    order_index: 1,
  },
];

export const LESSONS: Lesson[] = [
  {
    id: "lesson-24",
    module_id: "mod-1",
    course_id: "course-mern",
    lesson_number: 24,
    title: "Custom Hooks & Form State Patterns",
    type: "Video",
    duration: "38 min",
    order_index: 1,
    video_source: "url",
    status: "Published",
    video_url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    overview:
      "Learn how to extract repeated validation and fetch state into clean reusable hooks without over-engineering component trees.",
    due_label: "Completed",
    resources: [
      { id: "res-1", label: "Hook Patterns Cheatsheet", file_type: "PDF", size: "1.4 MB" },
      { id: "res-2", label: "Starter Repo & Exercises", file_type: "ZIP", size: "4.2 MB" },
    ],
  },
  {
    id: "lesson-25",
    module_id: "mod-2",
    course_id: "course-mern",
    lesson_number: 25,
    title: "Express Routing & Middleware Chains",
    type: "Video",
    duration: "44 min",
    order_index: 2,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-25",
    overview:
      "Structure Express routers by resource, handle async controller errors cleanly, and write request validation middleware.",
    due_label: "Due in 3 days",
    resources: [
      { id: "res-3", label: "Express Router Blueprint", file_type: "PDF", size: "980 KB" },
      { id: "res-4", label: "API Spec Worksheet", file_type: "DOCX", size: "620 KB" },
      { id: "res-5", label: "Postman Collection", file_type: "ZIP", size: "1.1 MB" },
    ],
  },
  {
    id: "lesson-26",
    module_id: "mod-2",
    course_id: "course-mern",
    lesson_number: 26,
    title: "REST Error Handling & Status Codes",
    type: "Notes",
    duration: "26 min",
    order_index: 3,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-26",
    overview:
      "Design predictable JSON error envelopes, map validation failures to 422 responses, and log stack traces safely.",
    due_label: "14 Dec 2026",
    resources: [
      { id: "res-6", label: "HTTP Status Matrix", file_type: "PDF", size: "740 KB" },
    ],
  },
  {
    id: "lesson-27",
    module_id: "mod-2",
    course_id: "course-mern",
    lesson_number: 27,
    title: "Building a Fee Ledger API Endpoint",
    type: "Code",
    duration: "52 min",
    order_index: 4,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-27",
    overview:
      "Implement paginated fee instalment endpoints with filter query parameters and server-side totals verification.",
    due_label: "16 Dec 2026",
    resources: [
      { id: "res-7", label: "Ledger Endpoint Seed Data", file_type: "ZIP", size: "2.3 MB" },
    ],
  },
  {
    id: "lesson-28",
    module_id: "mod-3",
    course_id: "course-mern",
    lesson_number: 28,
    title: "MongoDB Indexing & Aggregation Pipelines",
    type: "Video",
    duration: "48 min",
    order_index: 5,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-28",
    overview:
      "Speed up batch reporting queries with compound indexes and build multi-stage $group and $lookup pipelines.",
    due_label: "19 Dec 2026",
    resources: [
      { id: "res-8", label: "Aggregation Lab Sheet", file_type: "PDF", size: "1.8 MB" },
    ],
  },
  {
    id: "lesson-29",
    module_id: "mod-3",
    course_id: "course-mern",
    lesson_number: 29,
    title: "JWT Sessions & Refresh Token Rotation",
    type: "Video",
    duration: "41 min",
    order_index: 6,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-29",
    overview:
      "Store short-lived access tokens safely, issue HttpOnly refresh cookies, and invalidate compromised sessions.",
    due_label: "22 Dec 2026",
    resources: [
      { id: "res-9", label: "Auth Flow Diagram", file_type: "PDF", size: "860 KB" },
    ],
  },
  {
    id: "lesson-30",
    module_id: "mod-3",
    course_id: "course-mern",
    lesson_number: 30,
    title: "Capstone Deployment & Health Checks",
    type: "Code",
    duration: "55 min",
    order_index: 7,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/lesson-30",
    overview:
      "Configure environment variables, run database migrations, and wire automated uptime monitoring before grading.",
    due_label: "26 Dec 2026",
    resources: [
      { id: "res-10", label: "Deployment Checklist", file_type: "DOCX", size: "450 KB" },
    ],
  },
  {
    id: "lesson-fe-1",
    module_id: "mod-fe-1",
    course_id: "course-frontend",
    lesson_number: 1,
    title: "Responsive Grid & Clamp Typography",
    type: "Video",
    duration: "35 min",
    order_index: 1,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/fe-01",
    overview: "Create fluid page layouts without brittle media-query jumps.",
    due_label: "Completed",
    resources: [
      { id: "res-fe-1", label: "CSS Grid Lab", file_type: "ZIP", size: "1.2 MB" },
    ],
  },
  {
    id: "lesson-ui-1",
    module_id: "mod-ui-1",
    course_id: "course-uiux",
    lesson_number: 18,
    title: "Auto Layout Tokens & Spacing Scales",
    type: "Video",
    duration: "32 min",
    order_index: 1,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/ui-18",
    overview: "Translate design tokens into Figma variables with zero drift.",
    due_label: "Due in 4 days",
    resources: [
      { id: "res-ui-1", label: "Figma Token Starter", file_type: "ZIP", size: "3.4 MB" },
    ],
  },
  {
    id: "lesson-da-1",
    module_id: "mod-da-1",
    course_id: "course-data",
    lesson_number: 13,
    title: "Cohort Retention with SQL Window Functions",
    type: "Code",
    duration: "42 min",
    order_index: 1,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/da-13",
    overview: "Compute rolling 7-day student activity with PARTITION BY.",
    due_label: "15 Dec 2026",
    resources: [
      { id: "res-da-1", label: "SQL Dataset CSV", file_type: "ZIP", size: "2.1 MB" },
    ],
  },
  {
    id: "lesson-sec-1",
    module_id: "mod-sec-1",
    course_id: "course-security",
    lesson_number: 5,
    title: "Analyzing TCP Handshakes in Wireshark",
    type: "Video",
    duration: "40 min",
    order_index: 1,
    video_source: "none",
    status: "Published",
    video_url: "https://forgeline.edu.pk/streams/sec-05",
    overview: "Filter anomalous SYN traffic and inspect TLS negotiation headers.",
    due_label: "18 Dec 2026",
    resources: [
      { id: "res-sec-1", label: "PCAP Capture Sample", file_type: "ZIP", size: "5.8 MB" },
    ],
  },
];

export const INITIAL_LESSON_PROGRESS: LessonProgress[] = [
  {
    id: "lp-1",
    student_id: "prof-hamza",
    lesson_id: "lesson-24",
    status: "completed",
    completed_at: "09 Dec 2026",
  },
  {
    id: "lp-2",
    student_id: "prof-hamza",
    lesson_id: "lesson-25",
    status: "in_progress",
  },
  {
    id: "lp-3",
    student_id: "prof-hamza",
    lesson_id: "lesson-26",
    status: "upcoming",
  },
  {
    id: "lp-4",
    student_id: "prof-hamza",
    lesson_id: "lesson-27",
    status: "upcoming",
  },
  {
    id: "lp-5",
    student_id: "prof-hamza",
    lesson_id: "lesson-28",
    status: "upcoming",
  },
  {
    id: "lp-6",
    student_id: "prof-hamza",
    lesson_id: "lesson-29",
    status: "upcoming",
  },
  {
    id: "lp-7",
    student_id: "prof-hamza",
    lesson_id: "lesson-30",
    status: "upcoming",
  },
];

export const ASSIGNMENTS: Assignment[] = [
  {
    id: "asg-1",
    course_id: "course-mern",
    batch_id: "batch-web-04",
    title: "Express Student Attendance API",
    module_name: "Module 02 · Node.js & Express",
    due_date: "14 Dec 2026",
    max_score: 10,
    kind: "assignment",
    pass_mark: 5,
    required_for_certificate: true,
    submission_type: "github",
    instructions:
      "Build GET/POST endpoints for marking batch attendance with Zod payload validation and clean 400 error responses.",
  },
  {
    id: "asg-2",
    course_id: "course-mern",
    batch_id: "batch-web-04",
    title: "React Custom Hooks Dashboard Filter",
    module_name: "Module 01 · React State & Hooks",
    due_date: "08 Dec 2026",
    max_score: 10,
    kind: "assignment",
    pass_mark: 5,
    required_for_certificate: false,
    submission_type: "both",
    instructions:
      "Implement a debounced search + multi-pill filter hook that syncs state cleanly across list widgets.",
  },
  {
    id: "asg-3",
    course_id: "course-uiux",
    batch_id: "batch-uiux-03",
    title: "Mobile Fee Ledger Component Kit",
    module_name: "Module 01 · Component Systems",
    due_date: "18 Dec 2026",
    max_score: 10,
    kind: "assignment",
    pass_mark: 5,
    required_for_certificate: false,
    submission_type: "both",
    instructions:
      "Deliver auto-layout cards, status pills, and empty states in a shareable Figma link or ZIP export.",
  },
  {
    id: "asg-4",
    course_id: "course-data",
    batch_id: "batch-data-02",
    title: "SQL Batch Dropout Cohort Query",
    module_name: "Module 01 · SQL Window Functions",
    due_date: "20 Dec 2026",
    max_score: 10,
    kind: "assignment",
    pass_mark: 5,
    required_for_certificate: false,
    submission_type: "both",
    instructions:
      "Write a SQL script reporting weekly attendance retention per cohort without subqueries inside SELECT.",
  },
];

export const INITIAL_SUBMISSIONS: Submission[] = [
  {
    id: "sub-1",
    assignment_id: "asg-1",
    student_id: "prof-hamza",
    status: "not_submitted",
  },
  {
    id: "sub-2",
    assignment_id: "asg-2",
    student_id: "prof-hamza",
    status: "graded",
    github_url: "https://github.com/hamzarauf/react-hooks-filter",
    submitted_at: "07 Dec 2026",
    score: 8,
    feedback:
      "Clean hook abstraction and keyboard-accessible filter pills. Add an AbortController check on unmount.",
  },
  {
    id: "sub-3",
    assignment_id: "asg-3",
    student_id: "prof-hamza",
    status: "submitted",
    github_url: "https://github.com/hamzarauf/fee-ledger-figma-spec",
    submitted_at: "10 Dec 2026",
  },
  {
    id: "sub-4",
    assignment_id: "asg-4",
    student_id: "prof-hamza",
    status: "not_submitted",
  },
  // Submissions waiting in Instructor grading queue
  {
    id: "sub-5",
    assignment_id: "asg-1",
    student_id: "prof-mahnoor",
    status: "submitted",
    github_url: "https://github.com/mahnoor-iqbal/attendance-express-api",
    submitted_at: "11 Dec 2026 · 10:15 AM",
  },
  {
    id: "sub-6",
    assignment_id: "asg-1",
    student_id: "prof-usman",
    status: "submitted",
    file_name: "usman-attendance-api-v2.zip",
    submitted_at: "11 Dec 2026 · 11:40 AM",
  },
  {
    id: "sub-7",
    assignment_id: "asg-3",
    student_id: "prof-fatima",
    status: "submitted",
    github_url: "https://github.com/fatima-noor/figma-fee-kit",
    submitted_at: "10 Dec 2026 · 08:25 PM",
  },
  {
    id: "sub-8",
    assignment_id: "asg-4",
    student_id: "prof-usman",
    status: "submitted",
    file_name: "cohort_retention_query.sql",
    submitted_at: "10 Dec 2026 · 05:10 PM",
  },
];

export const INITIAL_PAYMENTS: Payment[] = [
  {
    id: "pay-1",
    receipt_no: "FGL-R-1182",
    student_id: "prof-hamza",
    batch_id: "batch-web-04",
    instalment_label: "Instalment 1 of 3",
    amount_pkr: 60000,
    paid_pkr: 45000,
    due_pkr: 15000,
    due_date: "20 Dec 2026",
    paid_at: "15 Nov 2026",
    status: "Installment plan",
  },
  {
    id: "pay-2",
    receipt_no: "FGL-R-1164",
    student_id: "prof-mahnoor",
    batch_id: "batch-web-04",
    instalment_label: "Full fee (3/3)",
    amount_pkr: 60000,
    paid_pkr: 60000,
    due_pkr: 0,
    due_date: "15 Nov 2026",
    paid_at: "12 Nov 2026",
    status: "Paid",
  },
  {
    id: "pay-3",
    receipt_no: "FGL-R-1190",
    student_id: "prof-usman",
    batch_id: "batch-data-02",
    instalment_label: "Instalment 2 of 3",
    amount_pkr: 48000,
    paid_pkr: 16000,
    due_pkr: 32000,
    due_date: "05 Dec 2026",
    status: "Pending dues",
  },
  {
    id: "pay-4",
    receipt_no: "FGL-R-1195",
    student_id: "prof-fatima",
    batch_id: "batch-uiux-03",
    instalment_label: "Full fee (2/2)",
    amount_pkr: 38000,
    paid_pkr: 38000,
    due_pkr: 0,
    due_date: "10 Nov 2026",
    paid_at: "08 Nov 2026",
    status: "Paid",
  },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    batch_id: "batch-web-04",
    author_id: "prof-ayesha",
    title: "React hooks Q&A today, 7:00 PM",
    body: "Bring your custom hook questions and Express router snippets. We will review live debugging patterns for Assignment 01.",
    tag: "LIVE CLASS",
    live_link: "https://meet.forgeline.edu.pk/batch-04-hooks",
    created_at: "11 Dec 2026 · 10:30 AM",
    read_count: 18,
    total_recipients: 28,
    is_read: false,
  },
  {
    id: "ann-2",
    batch_id: "batch-web-04",
    author_id: "prof-ayesha",
    title: "Express API assignment deadline reminder",
    body: "Push your repository to GitHub with a clear README before Sunday 14 Dec, 11:59 PM. Late submissions lose 1 mark per day.",
    tag: "DEADLINE",
    created_at: "09 Dec 2026 · 04:15 PM",
    read_count: 25,
    total_recipients: 28,
    is_read: false,
  },
  {
    id: "ann-3",
    batch_id: "batch-uiux-03",
    author_id: "prof-hira",
    title: "Design critique session moved to Lab 2",
    body: "Saturday morning critique will be held in Johar Town Campus Lab 2 and streamed on the portal for remote students.",
    tag: "SCHEDULE",
    created_at: "07 Dec 2026 · 02:00 PM",
    read_count: 22,
    total_recipients: 24,
    is_read: true,
  },
];

export const INITIAL_MESSAGES: Message[] = [
  // Batch 04 Group Chat
  {
    id: "msg-b1",
    thread_id: "batch-web-04",
    sender_id: "prof-ayesha",
    batch_id: "batch-web-04",
    body: "Morning Batch 04! Starter repo for Lesson 25 Express routing is uploaded under Resources.",
    sent_at: "09:15 AM",
  },
  {
    id: "msg-b2",
    thread_id: "batch-web-04",
    sender_id: "prof-mahnoor",
    batch_id: "batch-web-04",
    body: "Thanks Ma'am! Should we use Zod or express-validator for the attendance endpoint?",
    sent_at: "09:28 AM",
  },
  {
    id: "msg-b3",
    thread_id: "batch-web-04",
    sender_id: "prof-hamza",
    batch_id: "batch-web-04",
    body: "I used Zod with a tiny middleware wrapper — works cleanly with TypeScript types.",
    sent_at: "09:42 AM",
  },
  {
    id: "msg-b4",
    thread_id: "batch-web-04",
    sender_id: "prof-ayesha",
    batch_id: "batch-web-04",
    body: "Zod is preferred! We will walk through Hamza's pattern in tonight's 7 PM Q&A.",
    sent_at: "10:05 AM",
    is_unread: true,
  },
  {
    id: "msg-b5",
    thread_id: "batch-web-04",
    sender_id: "prof-usman",
    batch_id: "batch-web-04",
    body: "Are recordings uploaded right after 9 PM?",
    sent_at: "10:12 AM",
    is_unread: true,
  },

  // 1-on-1 Direct Messages
  {
    id: "msg-d1",
    thread_id: "dm-hamza-ayesha",
    sender_id: "prof-ayesha",
    recipient_id: "prof-hamza",
    body: "Hamza, your React Hooks dashboard filter scored 8/10. Check my note on AbortController cleanup.",
    sent_at: "Yesterday · 6:20 PM",
    is_unread: true,
  },
  {
    id: "msg-d2",
    thread_id: "dm-hamza-ayesha",
    sender_id: "prof-hamza",
    recipient_id: "prof-ayesha",
    body: "Got it, thank you! I'll add the cleanup effect before pushing the Express assignment.",
    sent_at: "Yesterday · 6:45 PM",
  },
  {
    id: "msg-d3",
    thread_id: "dm-hamza-bilal",
    sender_id: "prof-bilal",
    recipient_id: "prof-hamza",
    body: "Your receipt FGL-R-1182 for Instalment 1 (PKR 15,000) is verified. Next due date is 20 Dec 2026.",
    sent_at: "08 Dec · 11:10 AM",
    is_unread: true,
  },
  {
    id: "msg-d4",
    thread_id: "dm-mahnoor-ayesha",
    sender_id: "prof-mahnoor",
    recipient_id: "prof-ayesha",
    body: "Ma'am, I submitted my Express attendance API PR for review.",
    sent_at: "11 Dec · 10:18 AM",
    is_unread: true,
  },
  {
    id: "msg-d5",
    thread_id: "dm-usman-bilal",
    sender_id: "prof-usman",
    recipient_id: "prof-bilal",
    body: "Can I pay Instalment 2 via bank transfer today and upload the slip?",
    sent_at: "11 Dec · 09:40 AM",
    is_unread: true,
  },
];

export const CERTIFICATES: Certificate[] = [
  {
    id: "cert-1",
    certificate_code: "FGL-2026-0418",
    student_id: "prof-mahnoor",
    student_name: "Mahnoor Iqbal",
    course_title: "Full Stack (MERN)",
    batch_name: "Web Dev — Batch 04",
    issue_date: "18 Nov 2026",
    instructor_name: "Ayesha Tariq",
    grade: "Distinction · 94%",
  },
  {
    id: "cert-2",
    certificate_code: "FGL-2026-0419",
    student_id: "prof-usman",
    student_name: "Usman Saeed",
    course_title: "Data Analytics",
    batch_name: "Data Analytics — Batch 02",
    issue_date: "24 Nov 2026",
    instructor_name: "Zain Malik",
    grade: "Merit · 88%",
  },
  {
    id: "cert-3",
    certificate_code: "FGL-2026-0420",
    student_id: "prof-fatima",
    student_name: "Fatima Noor",
    course_title: "UI/UX Design",
    batch_name: "UI/UX — Batch 03",
    issue_date: "02 Dec 2026",
    instructor_name: "Hira Javed",
    grade: "Distinction · 91%",
  },
];

export const SCHEDULE_EVENTS: ScheduleEvent[] = [
  {
    id: "ev-1",
    batch_id: "batch-web-04",
    course_title: "Web Dev — Batch 04",
    title: "Express Routing Live Lab",
    day_index: 1, // MON
    date_num: 7,
    start_hour: 9,
    duration_hours: 2,
    kind: "live",
    join_url: "https://meet.forgeline.edu.pk/batch-04-lab",
    instructor_name: "Ayesha Tariq",
    room_label: "Online + Johar Town Lab 1",
  },
  {
    id: "ev-2",
    batch_id: "batch-uiux-03",
    course_title: "UI/UX — Batch 03",
    title: "Design Critique & Tokens",
    day_index: 2, // TUE
    date_num: 8,
    start_hour: 11,
    duration_hours: 2,
    kind: "review",
    join_url: "https://meet.forgeline.edu.pk/uiux-critique",
    instructor_name: "Hira Javed",
    room_label: "Johar Town Lab 2",
  },
  {
    id: "ev-3",
    batch_id: "batch-data-02",
    course_title: "Data Analytics — Batch 02",
    title: "SQL Cohort Query Lab",
    day_index: 3, // WED
    date_num: 9,
    start_hour: 13,
    duration_hours: 2,
    kind: "lab",
    join_url: "https://meet.forgeline.edu.pk/data-sql",
    instructor_name: "Zain Malik",
    room_label: "Online Stream",
  },
  {
    id: "ev-4",
    batch_id: "batch-web-04",
    course_title: "Web Dev — Batch 04",
    title: "React Hooks Q&A Session",
    day_index: 5, // FRI (11 Dec)
    date_num: 11,
    start_hour: 11,
    duration_hours: 2,
    kind: "live",
    join_url: "https://meet.forgeline.edu.pk/batch-04-hooks",
    instructor_name: "Ayesha Tariq",
    room_label: "Online Stream + Lab 1",
  },
  {
    id: "ev-5",
    batch_id: "batch-web-04",
    course_title: "Web Dev — Batch 04",
    title: "Assignment 01 Submission Due",
    day_index: 5, // FRI (11 Dec)
    date_num: 11,
    start_hour: 14,
    duration_hours: 1,
    kind: "deadline",
    instructor_name: "Ayesha Tariq",
    room_label: "Portal Submission",
  },
  {
    id: "ev-6",
    batch_id: "batch-uiux-03",
    course_title: "UI/UX — Batch 03",
    title: "Figma Prototype Walkthrough",
    day_index: 6, // SAT (12 Dec)
    date_num: 12,
    start_hour: 10,
    duration_hours: 2,
    kind: "review",
    join_url: "https://meet.forgeline.edu.pk/uiux-sat",
    instructor_name: "Hira Javed",
    room_label: "Johar Town Lab 2",
  },
];

export const INITIAL_ATTENDANCE = [
  {
    batch_id: "batch-web-04",
    student_id: "prof-hamza",
    sessions: [true, true, true, false, true, true],
  },
  {
    batch_id: "batch-web-04",
    student_id: "prof-mahnoor",
    sessions: [true, true, true, true, true, true],
  },
  {
    batch_id: "batch-data-02",
    student_id: "prof-usman",
    sessions: [true, false, true, true, false, true],
  },
  {
    batch_id: "batch-uiux-03",
    student_id: "prof-fatima",
    sessions: [true, true, true, true, true, false],
  },
];

export const LESSON_PERFORMANCE_DATA = [
  { module: "M1", label: "HTML/CSS", score: 68, isBest: false },
  { module: "M2", label: "JS Core", score: 74, isBest: false },
  { module: "M3", label: "React", score: 82, isBest: true },
  { module: "M4", label: "Node", score: 71, isBest: false },
  { module: "M5", label: "Mongo", score: 64, isBest: false },
];

export const TIME_SPENT_WEEKS = [
  {
    monthLabel: "December 2026 · Week 2",
    days: [
      { day: "Mon", video: 2.2, assignments: 1.1, quizzes: 0.6 },
      { day: "Tue", video: 1.6, assignments: 1.4, quizzes: 0.8 },
      { day: "Wed", video: 2.5, assignments: 0.9, quizzes: 0.7 },
      { day: "Thu", video: 1.8, assignments: 1.6, quizzes: 0.5 },
      { day: "Fri", video: 2.4, assignments: 1.2, quizzes: 0.9 },
      { day: "Sat", video: 3.1, assignments: 1.5, quizzes: 1.1 },
    ],
  },
  {
    monthLabel: "December 2026 · Week 1",
    days: [
      { day: "Mon", video: 1.9, assignments: 0.8, quizzes: 0.5 },
      { day: "Tue", video: 2.1, assignments: 1.2, quizzes: 0.7 },
      { day: "Wed", video: 1.4, assignments: 1.5, quizzes: 0.4 },
      { day: "Thu", video: 2.6, assignments: 1.1, quizzes: 0.8 },
      { day: "Fri", video: 2.0, assignments: 0.9, quizzes: 0.6 },
      { day: "Sat", video: 2.8, assignments: 1.4, quizzes: 1.0 },
    ],
  },
  {
    monthLabel: "November 2026 · Week 4",
    days: [
      { day: "Mon", video: 1.5, assignments: 1.0, quizzes: 0.5 },
      { day: "Tue", video: 2.3, assignments: 1.3, quizzes: 0.7 },
      { day: "Wed", video: 2.0, assignments: 1.1, quizzes: 0.6 },
      { day: "Thu", video: 1.7, assignments: 0.9, quizzes: 0.5 },
      { day: "Fri", video: 2.2, assignments: 1.4, quizzes: 0.8 },
      { day: "Sat", video: 2.5, assignments: 1.2, quizzes: 0.9 },
    ],
  },
];

export const LEARNING_TRACKS = [
  {
    id: "track-web",
    label: "Web Engineering",
    tiles: [
      {
        title: "Frontend Foundations",
        description:
          "Semantic HTML, fluid CSS layouts, and accessible component design systems.",
        courseId: "course-frontend",
      },
      {
        title: "React & State Architecture",
        description:
          "Hooks, routing, client caching, and form validation patterns used in real teams.",
        courseId: "course-mern",
      },
      {
        title: "APIs & Databases",
        description:
          "Express routing, PostgreSQL & MongoDB schemas, auth tokens, and error handling.",
        courseId: "course-mern",
      },
      {
        title: "Production Deployment",
        description:
          "Git workflows, environment secrets, CI checks, and capstone reviews with mentors.",
        courseId: "course-mern",
      },
    ],
  },
  {
    id: "track-design",
    label: "Product Design",
    tiles: [
      {
        title: "UX Research & Flows",
        description:
          "User interviews, task mapping, and information architecture for multi-role apps.",
        courseId: "course-uiux",
      },
      {
        title: "Figma Design Systems",
        description:
          "Variables, auto-layout grids, component variants, and developer handoff specs.",
        courseId: "course-uiux",
      },
      {
        title: "Interactive Prototyping",
        description:
          "Clickable user journeys tested with peers during Saturday campus critiques.",
        courseId: "course-uiux",
      },
      {
        title: "Portfolio Case Studies",
        description:
          "Four documented product projects ready for local studio and remote interviews.",
        courseId: "course-uiux",
      },
    ],
  },
  {
    id: "track-data",
    label: "Data & Security",
    tiles: [
      {
        title: "Analytical SQL",
        description:
          "Joins, CTEs, and window functions to answer revenue and retention questions.",
        courseId: "course-data",
      },
      {
        title: "Python Data Workflows",
        description:
          "Pandas cleaning scripts, automated CSV checks, and visual reporting notebooks.",
        courseId: "course-data",
      },
      {
        title: "Linux & Network Hardening",
        description:
          "Shell administration, firewall rules, packet inspection, and SSH key hygiene.",
        courseId: "course-security",
      },
      {
        title: "Web App Auditing",
        description:
          "OWASP top flaw checks, auth review, and structured security audit reports.",
        courseId: "course-security",
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    role: "student",
    title: "React hooks Q&A live session starts today at 7:00 PM",
    time: "35 min ago",
    unread: true,
    href: "/student/messages",
  },
  {
    id: "notif-2",
    role: "student",
    title: "Ayesha Tariq graded React Hooks Dashboard Filter (8/10)",
    time: "2 hours ago",
    unread: true,
    href: "/student/assignments",
  },
  {
    id: "notif-3",
    role: "student",
    title: "Receipt FGL-R-1182 confirmed for PKR 15,000",
    time: "Yesterday",
    unread: false,
    href: "/student",
  },
  {
    id: "notif-4",
    role: "instructor",
    title: "Mahnoor Iqbal submitted Express Student Attendance API",
    time: "20 min ago",
    unread: true,
    href: "/instructor/grading",
  },
  {
    id: "notif-5",
    role: "instructor",
    title: "17 total submissions waiting across 3 batches",
    time: "1 hour ago",
    unread: true,
    href: "/instructor/grading",
  },
  {
    id: "notif-6",
    role: "admin",
    title: "Usman Saeed has pending instalment dues (PKR 32,000)",
    time: "45 min ago",
    unread: true,
    href: "/admin/fees",
  },
  {
    id: "notif-7",
    role: "admin",
    title: "Web Dev — Batch 04 attendance reached 88% this week",
    time: "3 hours ago",
    unread: false,
    href: "/admin/batches",
  },
];

export const ACADEMY_STATS = {
  activeStudents: 386,
  publishedCourses: 5,
  avgBatchCompletion: 71,
  activeBatchesCount: 11,
  basePendingDuesPkr: 412500,
  baseInstructorToGradeCount: 17,
};

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

```


## `lib/store.tsx`

```tsx
"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Announcement,
  Assignment,
  Batch,
  Certificate,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Message,
  Module,
  NotificationItem,
  Payment,
  Profile,
  QuizQuestion,
  Role,
  ScheduleEvent,
  Submission,
} from "./types";
import { Session } from "./auth/session";
import { Scope } from "./api/scope";
import { registerToastHandler } from "./api/client";
import * as authApi from "./api/auth";
import * as studentsApi from "./api/students";
import * as batchesApi from "./api/batches";
import * as feesApi from "./api/fees";
import * as coursesApi from "./api/courses";
import * as modulesApi from "./api/modules";
import * as lessonsApi from "./api/lessons";
import * as progressApi from "./api/progress";
import * as assignmentsApi from "./api/assignments";
import * as submissionsApi from "./api/submissions";
import * as certificatesApi from "./api/certificates";
import * as messagesApi from "./api/messages";
import * as announcementsApi from "./api/announcements";
import * as analyticsApi from "./api/analytics";
import * as resourcesApi from "./api/resources";
import * as attendanceApi from "./api/attendance";
import { db } from "./api/mock-db";
import { NewBatchInput, RegisterStudentInput } from "./validation/schemas";
import { LessonFormInput } from "./validation/lessons";
import { AnnouncementFormInput } from "./api/announcements";

type ToastMessage = {
  id: string;
  title: string;
  tone: "mint" | "electric" | "rose";
};

type AppContextValue = {
  session: Session | null;
  sessionReady: boolean;
  scope: Scope;
  available3dAssets: string[];
  currentProfile: Profile;
  profiles: Profile[];
  messagePeers: Profile[];
  courses: Course[];
  batches: Batch[];
  enrollments: Enrollment[];
  modules: Module[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  quizQuestions: Record<string, QuizQuestion[]>;
  submissions: Submission[];
  payments: Payment[];
  announcements: (Announcement & { is_read: boolean })[];
  messages: Message[];
  certificates: Certificate[];
  scheduleEvents: ScheduleEvent[];
  notifications: NotificationItem[];
  announcementCardDismissed: boolean;
  dismissAnnouncementCard: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toasts: ToastMessage[];
  pushToast: (title: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;

  // Derived metrics
  toGradeCount: number;
  pendingDuesTotal: number;
  unreadAnnouncementsCount: number;
  unreadDirectMessagesCount: number;
  refresh: () => Promise<void>;

  // Actions (all async under the hood; UI updates after refresh)
  markLessonComplete: (lessonId: string) => void;
  submitAssignment: (
    assignmentId: string,
    payload: {
      github_url?: string;
      file_name?: string;
      answers?: Record<string, number>;
    }
  ) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;
  sendMessage: (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => void;
  markAnnouncementRead: (announcementId: string) => void;
  createAnnouncement: (payload: AnnouncementFormInput) => void;
  markAllNotificationsRead: () => void;
  toggleCourseStatus: (courseId: string) => void;
  assignCourseInstructor: (courseId: string, instructorId: string) => void;
  createCourse: (input: {
    title: string;
    category: Course["category"];
    description: string;
    duration_label: string;
    fee_pkr: number;
    instalments_count: number;
    thumbnail_url?: string;
  }) => void;
  addLesson: (payload: LessonFormInput & { module_id: string; course_id: string }) => void;
  updateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  deleteLesson: (lessonId: string) => void;
  reorderLesson: (lessonId: string, direction: "up" | "down") => void;
  moveLesson: (lessonId: string, targetIndex: number) => void;
  uploadLessonVideo: (lessonId: string, file: File) => void;
  updateCourse: (
    courseId: string,
    patch: {
      title?: string;
      description?: string;
      duration_label?: string;
      fee_pkr?: number;
      instalments_count?: number;
      thumbnail_url?: string;
      status?: Course["status"];
    }
  ) => void;
  createModule: (courseId: string, title: string) => void;
  renameModule: (moduleId: string, title: string) => void;
  deleteModule: (moduleId: string) => void;
  reorderModule: (moduleId: string, direction: "up" | "down") => void;
  attachResource: (
    lessonId: string,
    input: { label: string; file_type: "PDF" | "DOCX" | "ZIP" | "PPTX"; size: string }
  ) => void;
  removeResource: (lessonId: string, resourceId: string) => void;
  createBatch: (payload: NewBatchInput) => void;
  registerStudent: (payload: RegisterStudentInput) => void;
  assignStudentToBatch: (batchId: string, studentId: string) => void;
  removeStudentFromBatch: (batchId: string, studentId: string) => void;
  markAttendanceCell: (
    batchId: string,
    studentId: string,
    sessionDate: string
  ) => void;
  recordPayment: (paymentId: string, amountPkr: number) => void;
  createAssignment: (payload: Parameters<typeof assignmentsApi.createAssignment>[1]) => void;
  updateProfile: (payload: { full_name: string; phone: string; city?: string }) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const FALLBACK_SCOPE: Scope = { role: "student", userId: "prof-hamza" };

export function AppProvider({
  children,
  available3dAssets = [],
}: {
  children: React.ReactNode;
  available3dAssets?: string[];
}) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const scopeRef = useRef<Scope>(FALLBACK_SCOPE);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [messagePeers, setMessagePeers] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<Record<string, QuizQuestion[]>>({});
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [announcements, setAnnouncements] = useState<(Announcement & { is_read: boolean })[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    () => db.notifications.map((n) => ({ ...n }))
  );
  const [announcementCardDismissed, setAnnouncementCardDismissed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const scope: Scope = session
    ? { role: session.role, userId: session.userId }
    : FALLBACK_SCOPE;
  scopeRef.current = scope;

  const pushToast = (title: string, tone: ToastMessage["tone"] = "mint") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    registerToastHandler(pushToast);
    return () => registerToastHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = async () => {
    const s = scopeRef.current;
    const [
      p,
      peers,
      c,
      b,
      enr,
      mods,
      les,
      prog,
      asg,
      subs,
      pays,
      anns,
      msgs,
      certs,
      sched,
      stats,
    ] = await Promise.all([
      studentsApi.listAllProfiles(s),
      messagesApi.listMessagePeers(s),
      coursesApi.listCourses(s),
      batchesApi.listBatches(s),
      analyticsApi.listEnrollments(s),
      modulesApi.listModules(s),
      lessonsApi.listLessons(s),
      progressApi.listLessonProgress(s),
      assignmentsApi.listAssignments(s),
      submissionsApi.listSubmissions(s),
      feesApi.listPayments(s),
      announcementsApi.listAnnouncements(s),
      messagesApi.listMessages(s),
      certificatesApi.listCertificates(s),
      analyticsApi.listScheduleEvents(s),
      analyticsApi.getDashboardStats(s),
    ]);

    setProfiles(p);
    setMessagePeers(peers);
    setCourses(c);
    setBatches(b);
    setEnrollments(enr);
    setModules(mods);
    setLessons(les);
    setLessonProgress(prog);
    setAssignments(asg);
    setSubmissions(subs);
    setPayments(pays);
    setAnnouncements(anns);
    setMessages(msgs);
    setCertificates(certs);
    setScheduleEvents(sched);
    setToGradeCount(stats.toGradeCount);
    setPendingDues(stats.pendingDuesPkr);

    // Quiz questions for quiz-type assignments visible to this scope
    const quizMap: Record<string, QuizQuestion[]> = {};
    for (const a of asg) {
      if (a.kind === "quiz") {
        quizMap[a.id] = await assignmentsApi.listQuizQuestions(a.id);
      }
    }
    setQuizQuestions(quizMap);
  };

  const [toGradeCount, setToGradeCount] = useState(0);
  const [pendingDues, setPendingDues] = useState(0);

  // Bootstrap: read mock session cookie via /api/session, then load scoped data.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await authApi.getSessionProfile();
      if (cancelled) return;
      if (!result) {
        // No session — middleware should have redirected already; be safe.
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/verify") && window.location.pathname !== "/") {
          router.replace("/login");
        }
        setSessionReady(true);
        return;
      }
      setSession({
        userId: result.user.userId,
        role: result.user.role as Role,
        name: result.user.name,
        email: result.user.email,
        exp: Date.now() + 1000,
      });
      scopeRef.current = {
        role: result.user.role as Role,
        userId: result.user.userId,
      };
      await refresh();
      if (!cancelled) setSessionReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentProfile =
    profiles.find((p) => p.id === session?.userId) ??
    profiles[0] ?? {
      id: session?.userId ?? "",
      full_name: session?.name ?? "",
      email: session?.email ?? "",
      phone: "",
      role: session?.role ?? "student",
      avatar_initials: "?",
      avatar_color: "#2F5BFF",
      city: "",
      joined_at: "",
    };

  const unreadAnnouncementsCount = announcements.filter((a) => !a.is_read).length;

  const unreadDirectMessagesCount = messages.filter(
    (m) =>
      !m.batch_id &&
      m.is_unread &&
      m.sender_id !== session?.userId
  ).length;

  // ---- Actions: call the service layer, then refresh scoped state ----

  const run = (
    fn: () => Promise<unknown>,
    toast?: { title: string; tone?: ToastMessage["tone"] }
  ) => {
    fn()
      .then(() => refresh())
      .catch((err) => {
        pushToast(
          err instanceof Error && err.message
            ? err.message
            : "Something went wrong. Please try again.",
          "rose"
        );
      });
    if (toast) pushToast(toast.title, toast.tone);
  };

  const markLessonComplete = (lessonId: string) => {
    run(
      () => progressApi.markLessonComplete(scopeRef.current, lessonId),
      { title: "Lesson marked complete. Progress updated.", tone: "mint" }
    );
  };

  const submitAssignment = (
    assignmentId: string,
    payload: {
      github_url?: string;
      file_name?: string;
      answers?: Record<string, number>;
    }
  ) => {
    run(
      () => submissionsApi.submitAssignment(scopeRef.current, assignmentId, payload),
      { title: "Assignment submitted for instructor review.", tone: "mint" }
    );
  };

  const gradeSubmission = (submissionId: string, score: number, feedback: string) => {
    run(
      () => submissionsApi.gradeSubmission(scopeRef.current, submissionId, score, feedback),
      { title: `Graded submission (${score} marks). Queue updated.`, tone: "mint" }
    );
  };

  const sendMessage = (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => {
    run(() => messagesApi.sendMessage(scopeRef.current, threadId, body, options));
  };

  const markAnnouncementRead = (announcementId: string) => {
    run(() => announcementsApi.markAnnouncementRead(scopeRef.current, announcementId));
  };

  const createAnnouncement = (payload: AnnouncementFormInput) => {
    run(
      () => announcementsApi.createAnnouncement(scopeRef.current, payload),
      { title: "Announcement posted to batch feed.", tone: "electric" }
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    pushToast("All notifications marked as read.", "electric");
  };

  const toggleCourseStatus = (courseId: string) => {
    run(
      () => coursesApi.toggleCourseStatus(scopeRef.current, courseId),
      { title: "Course visibility updated.", tone: "electric" }
    );
  };

  const assignCourseInstructor = (courseId: string, instructorId: string) => {
    run(
      () => coursesApi.assignCourseInstructor(scopeRef.current, courseId, instructorId),
      { title: "Instructor assignment updated.", tone: "mint" }
    );
  };

  const createCourse = (input: Parameters<typeof coursesApi.createCourse>[1]) => {
    run(
      () => coursesApi.createCourse(scopeRef.current, input),
      { title: "Course created as draft.", tone: "mint" }
    );
  };

  const addLesson = (payload: LessonFormInput & { module_id: string; course_id: string }) => {
    run(
      () => lessonsApi.createLesson(scopeRef.current, payload),
      { title: `Added "${payload.title}" to module.`, tone: "mint" }
    );
  };

  const updateLesson = (lessonId: string, patch: Partial<Lesson>) => {
    run(
      () => lessonsApi.updateLesson(scopeRef.current, lessonId, patch),
      { title: "Lesson details saved.", tone: "mint" }
    );
  };

  const deleteLesson = (lessonId: string) => {
    run(
      () => lessonsApi.deleteLesson(scopeRef.current, lessonId),
      { title: "Lesson removed from module.", tone: "rose" }
    );
  };

  const reorderLesson = (lessonId: string, direction: "up" | "down") => {
    run(() => lessonsApi.reorderLesson(scopeRef.current, lessonId, direction));
  };

  const moveLesson = (lessonId: string, targetIndex: number) => {
    run(() => lessonsApi.moveLesson(scopeRef.current, lessonId, targetIndex));
  };

  const uploadLessonVideo = (lessonId: string, file: File) => {
    run(
      () => lessonsApi.uploadLessonVideo(scopeRef.current, lessonId, file),
      { title: "Video uploaded to lesson.", tone: "mint" }
    );
  };

  const updateCourse = (
    courseId: string,
    patch: Parameters<typeof coursesApi.updateCourse>[2]
  ) => {
    run(
      () => coursesApi.updateCourse(scopeRef.current, courseId, patch),
      { title: "Course details saved.", tone: "mint" }
    );
  };

  const createModule = (courseId: string, title: string) => {
    run(
      () => modulesApi.createModule(scopeRef.current, courseId, title),
      { title: "Module added.", tone: "mint" }
    );
  };

  const renameModule = (moduleId: string, title: string) => {
    run(
      () => modulesApi.renameModule(scopeRef.current, moduleId, title),
      { title: "Module renamed.", tone: "mint" }
    );
  };

  const deleteModule = (moduleId: string) => {
    run(
      () => modulesApi.deleteModule(scopeRef.current, moduleId),
      { title: "Module deleted.", tone: "rose" }
    );
  };

  const reorderModule = (moduleId: string, direction: "up" | "down") => {
    run(() => modulesApi.reorderModule(scopeRef.current, moduleId, direction));
  };

  const attachResource = (
    lessonId: string,
    input: { label: string; file_type: "PDF" | "DOCX" | "ZIP" | "PPTX"; size: string }
  ) => {
    run(
      () => resourcesApi.attachResource(scopeRef.current, lessonId, input),
      { title: "Resource attached to lesson.", tone: "mint" }
    );
  };

  const removeResource = (lessonId: string, resourceId: string) => {
    run(() => resourcesApi.removeResource(scopeRef.current, lessonId, resourceId));
  };

  const createBatch = (payload: NewBatchInput) => {
    run(
      () => batchesApi.createBatch(scopeRef.current, payload),
      { title: `Created batch "${payload.name}".`, tone: "mint" }
    );
  };

  const registerStudent = (payload: RegisterStudentInput) => {
    run(
      () => studentsApi.registerStudent(scopeRef.current, payload),
      { title: "Student registered and enrolled.", tone: "mint" }
    );
  };

  const assignStudentToBatch = (batchId: string, studentId: string) => {
    run(
      () => batchesApi.assignStudentToBatch(scopeRef.current, batchId, studentId),
      { title: "Student added to batch.", tone: "mint" }
    );
  };

  const removeStudentFromBatch = (batchId: string, studentId: string) => {
    run(
      () => batchesApi.removeStudentFromBatch(scopeRef.current, batchId, studentId),
      { title: "Student removed from batch.", tone: "rose" }
    );
  };

  const markAttendanceCell = (batchId: string, studentId: string, sessionDate: string) => {
    run(() => attendanceApi.markAttendance(scopeRef.current, batchId, studentId, sessionDate));
  };

  const recordPayment = (paymentId: string, amountPkr: number) => {
    run(
      () => feesApi.recordPayment(scopeRef.current, paymentId, amountPkr),
      { title: `Recorded payment of PKR ${amountPkr.toLocaleString("en-PK")}.`, tone: "mint" }
    );
  };

  const createAssignment = (payload: Parameters<typeof assignmentsApi.createAssignment>[1]) => {
    run(
      () => assignmentsApi.createAssignment(scopeRef.current, payload),
      { title: "Assignment published to batch.", tone: "electric" }
    );
  };

  const updateProfile = (payload: { full_name: string; phone: string; city?: string }) => {
    run(
      () => studentsApi.updateProfile(scopeRef.current, payload),
      { title: "Profile updated.", tone: "mint" }
    );
  };

  // Local imports aliased to avoid name clashes above
  // (kept at bottom for readability of the action list)
  return (
    <AppContext.Provider
      value={{
        session,
        sessionReady,
        scope,
        available3dAssets,
        currentProfile,
        profiles,
        messagePeers,
        courses,
        batches,
        enrollments,
        modules,
        lessons,
        lessonProgress,
        assignments,
        quizQuestions,
        submissions,
        payments,
        announcements,
        messages,
        certificates,
        scheduleEvents,
        notifications,
        announcementCardDismissed,
        dismissAnnouncementCard: () => setAnnouncementCardDismissed(true),
        searchQuery,
        setSearchQuery,
        toasts,
        pushToast,
        dismissToast,
        toGradeCount,
        pendingDuesTotal: pendingDues,
        unreadAnnouncementsCount,
        unreadDirectMessagesCount,
        refresh,
        markLessonComplete,
        submitAssignment,
        gradeSubmission,
        sendMessage,
        markAnnouncementRead,
        createAnnouncement,
        markAllNotificationsRead,
        toggleCourseStatus,
        assignCourseInstructor,
        createCourse,
        addLesson,
        updateLesson,
        deleteLesson,
        reorderLesson,
        moveLesson,
        uploadLessonVideo,
        updateCourse,
        createModule,
        renameModule,
        deleteModule,
        reorderModule,
        attachResource,
        removeResource,
        createBatch,
        registerStudent,
        assignStudentToBatch,
        removeStudentFromBatch,
        markAttendanceCell,
        recordPayment,
        createAssignment,
        updateProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppProvider");
  }
  return ctx;
}

```


## `lib/types.ts`

```ts
export type Role = "student" | "instructor" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  avatar_initials: string;
  avatar_color: string;
  city: string;
  joined_at: string;
};

export type CourseCategory = "Development" | "Design" | "Data" | "Security";

export type CourseIllustration =
  | "code-blocks"
  | "laptop"
  | "pen-tool"
  | "chart-cube"
  | "shield";

export type Course = {
  id: string;
  slug: string;
  title: string;
  category: CourseCategory;
  tag: string;
  description: string;
  duration_label: string;
  modules_count: number;
  projects_count: number;
  fee_pkr: number;
  instalments_count: number;
  next_batch_date: string;
  seats_left: number;
  status: "Published" | "Draft";
  instructor_id: string;
  illustration: CourseIllustration;
  topics: string[];
  schedule_summary: string;
  thumbnail_url?: string;
  created_by?: string;
};

export type Batch = {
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
};

export type Enrollment = {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  enrolled_at: string;
  progress_pct: number;
  lessons_completed: number;
  lessons_total: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  attendance_pct: number;
};

export type Module = {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
};

export type LessonType = "Video" | "Notes" | "Code";

export type LessonResource = {
  id: string;
  label: string;
  file_type: "PDF" | "DOCX" | "ZIP" | "PPTX";
  size: string;
};

export type LessonVideoSource = "file" | "url" | "none";

export type Lesson = {
  id: string;
  module_id: string;
  course_id: string;
  lesson_number: number;
  title: string;
  type: LessonType;
  duration: string;
  order_index: number;
  video_source: LessonVideoSource;
  video_url: string;
  overview: string;
  due_label?: string;
  status: "Draft" | "Published";
  resources: LessonResource[];
};

export type LessonProgress = {
  id: string;
  student_id: string;
  lesson_id: string;
  status: "completed" | "in_progress" | "upcoming";
  completed_at?: string;
};

export type AssignmentKind = "assignment" | "quiz";

export type Assignment = {
  id: string;
  course_id: string;
  batch_id: string;
  module_id?: string;
  kind: AssignmentKind;
  title: string;
  module_name: string;
  due_date: string;
  max_score: number;
  pass_mark: number;
  required_for_certificate: boolean;
  submission_type: "file" | "github" | "both";
  time_limit_minutes?: number;
  instructions: string;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
};

export type QuizQuestionMap = Record<string, QuizQuestion[]>; // keyed by assignment id

export type SubmissionStatus = "not_submitted" | "submitted" | "graded";

export type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  github_url?: string;
  file_name?: string;
  submitted_at?: string;
  score?: number;
  feedback?: string;
  answers?: Record<string, number>; // quiz: questionId -> chosen option index
};

export type PaymentStatus = "Paid" | "Installment plan" | "Pending dues";

export type Payment = {
  id: string;
  receipt_no: string;
  student_id: string;
  batch_id: string;
  instalment_label: string;
  amount_pkr: number;
  paid_pkr: number;
  due_pkr: number;
  due_date: string;
  paid_at?: string;
  status: PaymentStatus;
};

export type Announcement = {
  id: string;
  batch_id: string;
  author_id: string;
  title: string;
  body: string;
  tag: string;
  live_link?: string;
  created_at: string;
  read_count: number;
  total_recipients: number;
  is_read?: boolean;
};

export type Message = {
  id: string;
  thread_id: string;
  sender_id: string;
  recipient_id?: string;
  batch_id?: string;
  body: string;
  sent_at: string;
  is_unread?: boolean;
};

export type Certificate = {
  id: string;
  certificate_code: string;
  student_id: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  issue_date: string;
  instructor_name: string;
  grade: string;
};

export type ScheduleEvent = {
  id: string;
  batch_id: string;
  course_title: string;
  title: string;
  day_index: number; // 0=SUN ... 6=SAT
  date_num: number;
  start_hour: number; // e.g. 9 for 09:00
  duration_hours: number;
  kind: "live" | "deadline" | "lab" | "review";
  join_url?: string;
  instructor_name: string;
  room_label: string;
};

export type AttendanceStatus = "present" | "absent" | "late" | "unmarked";

export type AttendanceSession = {
  date: string;
  status: AttendanceStatus;
};

export type AttendanceRecord = {
  batch_id: string;
  student_id: string;
  sessions: AttendanceSession[];
};

export type NotificationItem = {
  id: string;
  role: Role;
  title: string;
  time: string;
  unread: boolean;
  href: string;
};

```


## `lib/utils.ts`

```ts
// Shared display helpers.

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

// Mask a phone number for lists: "+92 300 4189201" -> "0300•••4189"-style.
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  const last4 = digits.slice(-4);
  // Prefer local 03XXXXXXXXX format
  const local = digits.startsWith("92")
    ? `0${digits.slice(2)}`
    : digits.startsWith("3")
    ? `0${digits}`
    : digits;
  if (local.length >= 11) {
    return `${local.slice(0, 4)}•••${local.slice(-4)}`;
  }
  return `${digits.slice(0, 4)}•••${last4}`;
}

export function isFutureDateTime(value: string): boolean {
  const t = new Date(value).getTime();
  return !Number.isNaN(t) && t > Date.now();
}

export function isPastDue(dueLabel: string): boolean {
  // dueLabel like "14 Dec 2026" — compare loosely; used for late badges.
  const t = new Date(dueLabel).getTime();
  return !Number.isNaN(t) && t < Date.now();
}

```


## `lib/validation/common.ts`

```ts
import { z } from "zod";

// Pakistan mobile: 03XXXXXXXXX (11 digits). Accepts spaces/dashes/parens.
export const pakistanPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^03\d{9}$/, "Enter a valid Pakistani mobile (03XXXXXXXXX).")
  );

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Enter a valid email address.")
  .max(120, "Email is too long.");

export const httpsUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL.")
  .refine((v) => v.startsWith("https://"), {
    message: "Link must use https://",
  });

export const githubUrlSchema = z
  .string()
  .trim()
  .min(1, "GitHub URL is required.")
  .url("Enter a valid URL.")
  .refine((v) => /^https:\/\/github\.com\/[\w.-]+(\/[\w.-]+)*\/?$/.test(v), {
    message: "Must be an https://github.com/... link.",
  });

export type YoutubeVimeoKind = "youtube" | "vimeo";

export function parseVideoUrl(raw: string): {
  kind: YoutubeVimeoKind;
  embedUrl: string;
} | null {
  const url = raw.trim();
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      const id =
        v ??
        (parts[0] === "watch" ? undefined : parts[1] === "watch" ? u.searchParams.get("v") : parts[1]);
      const videoId = v ?? (parts[0] === "shorts" ? parts[1] : parts[0] === "embed" ? parts[1] : v);
      const resolved = videoId && /^[\w-]{6,20}$/.test(videoId) ? videoId : null;
      if (resolved) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${resolved}`,
        };
      }
      return null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^[\w-]{6,20}$/.test(id)) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
      return null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const parts = u.pathname.split("/").filter(Boolean);
      const id = /^\d+$/.test(parts[parts.length - 1] ?? "")
        ? parts[parts.length - 1]
        : null;
      if (id) {
        return { kind: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
      }
      return null;
    }
    return null;
  } catch {
    return null;
  }
}

export const videoSourceUrlSchema = z
  .string()
  .trim()
  .min(1, "Paste a YouTube or Vimeo URL.")
  .refine((v) => parseVideoUrl(v) !== null, {
    message: "Only https YouTube or Vimeo links are supported.",
  });

export const pkrAmountSchema = z
  .string()
  .trim()
  .min(1, "Amount is required.")
  .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid amount (e.g. 15000).")
  .transform(Number)
  .pipe(z.number().positive("Amount must be greater than 0."));

// Client-side file checks. The server will re-validate on upload.
export const FILE_RULES = {
  video: {
    maxBytes: 50 * 1024 * 1024,
    mime: ["video/mp4", "video/webm"],
    ext: [".mp4", ".webm"],
    label: "MP4 or WebM video up to 50 MB",
  },
  resource: {
    maxBytes: 20 * 1024 * 1024,
    mime: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/zip",
      "application/x-zip-compressed",
    ],
    ext: [".pdf", ".docx", ".pptx", ".zip"],
    label: "PDF, DOCX, PPTX or ZIP up to 20 MB",
  },
  image: {
    maxBytes: 2 * 1024 * 1024,
    mime: ["image/jpeg", "image/png", "image/webp"],
    ext: [".jpg", ".jpeg", ".png", ".webp"],
    label: "JPG, PNG or WebP image up to 2 MB",
  },
  submission: {
    maxBytes: 20 * 1024 * 1024,
    mime: ["application/pdf", "application/zip", "application/x-zip-compressed"],
    ext: [".pdf", ".zip"],
    label: "PDF or ZIP file up to 20 MB",
  },
} as const;

export type FileRuleKind = keyof typeof FILE_RULES;

export function validateFile(
  file: File,
  kind: FileRuleKind
): { ok: true } | { ok: false; error: string } {
  const rule = FILE_RULES[kind];
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  const mimeOk = rule.mime.includes(file.type as never);
  const extOk = rule.ext.includes(ext as never);
  if (!mimeOk && !extOk) {
    return { ok: false, error: `Unsupported file type. Allowed: ${rule.label}.` };
  }
  if (file.size > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return { ok: false, error: `File is too large. Maximum size is ${mb} MB.` };
  }
  if (file.size === 0) {
    return { ok: false, error: "File is empty." };
  }
  return { ok: true };
}

```


## `lib/validation/lessons.ts`

```ts
import { z } from "zod";
import { videoSourceUrlSchema, httpsUrlSchema } from "./common";

export const lessonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Lesson title is required.")
    .max(120, "Title is too long."),
  type: z.enum(["Video", "Notes", "Code"]),
  duration: z
    .string()
    .trim()
    .min(1, "Duration is required.")
    .max(30),
  video_source: z.enum(["file", "url"]),
  video_url: z.string().trim(),
  overview: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["Draft", "Published"]).default("Draft"),
});

export type LessonFormInput = z.infer<typeof lessonSchema>;

export function validateLessonVideo(
  input: Pick<LessonFormInput, "video_source" | "video_url">
): string | null {
  if (input.video_source === "url") {
    const parsed = videoSourceUrlSchema.safeParse(input.video_url);
    if (!parsed.success) {
      return parsed.error.issues[0]?.message ?? "Invalid video URL.";
    }
  }
  return null;
}

export const moduleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Module title is required.")
    .max(120, "Title is too long."),
});

export const assignmentSchema = z
  .object({
    kind: z.enum(["assignment", "quiz"]),
    course_id: z.string().min(1, "Choose a course."),
    module_id: z.string().min(1, "Choose a module."),
    title: z
      .string()
      .trim()
      .min(4, "Title is required.")
      .max(140, "Title is too long."),
    instructions: z
      .string()
      .trim()
      .min(10, "Instructions must be at least 10 characters.")
      .max(2000, "Instructions are too long."),
    deadline: z.string().min(1, "Deadline is required."),
    max_marks: z.coerce
      .number()
      .int()
      .min(1, "Max marks must be at least 1.")
      .max(500, "Max marks is too large."),
    pass_mark: z.coerce
      .number()
      .min(0, "Pass mark cannot be negative."),
    required_for_certificate: z.boolean(),
    submission_type: z.enum(["file", "github", "both"]),
    time_limit_minutes: z.coerce.number().int().min(1).max(600).optional(),
    questions: z
      .array(
        z.object({
          question: z.string().trim().min(5, "Question is too short."),
          options: z
            .array(z.string().trim().min(1, "Option cannot be empty."))
            .length(4, "Each question needs exactly 4 options."),
          correct_index: z.number().int().min(0).max(3),
          marks: z.coerce.number().min(1).max(100),
        })
      )
      .optional(),
  })
  .refine((v) => v.pass_mark <= v.max_marks, {
    message: "Pass mark cannot exceed max marks.",
    path: ["pass_mark"],
  })
  .refine(
    (v) =>
      v.kind !== "quiz" ||
      (v.questions && v.questions.length > 0 &&
        v.questions.every((q) => q.question.trim().length >= 5)),
    {
      message: "A quiz needs at least one complete MCQ question.",
      path: ["questions"],
    }
  )
  .refine((v) => new Date(v.deadline).getTime() > Date.now(), {
    message: "Deadline must be in the future.",
    path: ["deadline"],
  });

export type AssignmentFormInput = z.infer<typeof assignmentSchema>;

export const gradeSchema = z.object({
  score: z.coerce
    .number()
    .min(0, "Score cannot be negative.")
    .max(500, "Score is above the maximum marks."),
  feedback: z
    .string()
    .trim()
    .min(5, "Write short actionable feedback.")
    .max(2000, "Feedback is too long."),
});

export const submissionSchema = z
  .object({
    github_url: z.string().trim().optional(),
    file_name: z.string().trim().optional(),
  })
  .refine(
    (v) =>
      (v.github_url && /^https:\/\/github\.com\//.test(v.github_url)) ||
      Boolean(v.file_name),
    { message: "Provide a GitHub link or attach a file." }
  );

export const liveLinkSchema = httpsUrlSchema;

```


## `lib/validation/schemas.ts`

```ts
import { z } from "zod";
import { pakistanPhoneSchema, emailSchema } from "./common";

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .min(6, "Password must be at least 6 characters."),
});

export const registerStudentSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(80, "Full name is too long."),
  email: emailSchema,
  phone: pakistanPhoneSchema,
  course_id: z.string().min(1, "Choose a course."),
  batch_id: z.string().min(1, "Choose a batch."),
  fee_plan: z.enum(["full", "installment", "pending"]),
  instalments_count: z.coerce
    .number()
    .int("Instalments must be a whole number.")
    .min(1, "At least 1 instalment.")
    .max(12, "At most 12 instalments."),
  first_payment_pkr: z.coerce
    .number()
    .positive("First payment must be greater than 0.")
    .max(10_000_000, "Amount is too large."),
});

export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;

export const newBatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Batch name is required.")
    .max(80, "Batch name is too long."),
  course_id: z.string().min(1, "Choose a course."),
  instructor_id: z.string().min(1, "Choose an instructor."),
  start_date: z.string().trim().min(1, "Start date is required."),
  timing: z.string().trim().min(3, "Weekly timing is required."),
  capacity: z.coerce
    .number()
    .int()
    .min(1, "Capacity must be at least 1.")
    .max(200, "Capacity is too large."),
});

export type NewBatchInput = z.infer<typeof newBatchSchema>;

export const recordPaymentSchema = z.object({
  payment_id: z.string().min(1, "Choose a student account."),
  amount_pkr: z.coerce
    .number()
    .positive("Amount must be greater than 0.")
    .max(10_000_000, "Amount is too large."),
});

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(80, "Full name is too long."),
  phone: pakistanPhoneSchema,
  city: z.string().trim().max(80).optional(),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z.string().min(8, "New password must be at least 8 characters."),
    confirm_password: z.string().min(1, "Confirm your new password."),
  })
  .refine((v) => v.new_password === v.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export const announcementSchema = z.object({
  batch_id: z.string().min(1, "Choose a batch."),
  title: z
    .string()
    .trim()
    .min(4, "Title is required.")
    .max(120, "Title is too long."),
  body: z
    .string()
    .trim()
    .min(4, "Message is required.")
    .max(2000, "Message is too long."),
  live_link: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^https:\/\//.test(v), {
      message: "Live-class link must start with https://",
    }),
});

export const directMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a message first.")
    .max(2000, "Message is too long."),
});

```


## `middleware.ts`

```ts
// UI guards are for user experience only.
// Real enforcement = Supabase RLS + backend API checks.

import { NextRequest, NextResponse } from "next/server";
import {
  decodeSessionCookie,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/permissions";

const PUBLIC_PREFIXES = [
  "/",
  "/login",
  "/verify",
  "/unauthorized",
  "/_next",
  "/api",
  "/favicon",
];

function isPublic(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some(
    (p) => p !== "/" && (pathname === p || pathname.startsWith(`${p}/`))
  );
}

function roleHome(role: string): string {
  return ROLE_HOME[role as keyof typeof ROLE_HOME] ?? "/login";
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = decodeSessionCookie(req.cookies.get(SESSION_COOKIE)?.value);

  // Logged-in users should not see the login page.
  if (pathname === "/login" || pathname === "/login/") {
    if (session) {
      const next = req.nextUrl.searchParams.get("next");
      const target =
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : roleHome(session.role);
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  const allowedPrefixes =
    session.role === "admin"
      ? ["/admin", "/instructor"]
      : session.role === "instructor"
      ? ["/instructor"]
      : ["/student"];

  const permitted = allowedPrefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!permitted) {
    // Wrong role for this area → 403 page
    if (pathname.startsWith("/admin") || pathname.startsWith("/instructor") || pathname.startsWith("/student")) {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
    // Any other authenticated route → own dashboard
    return NextResponse.redirect(new URL(roleHome(session.role), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|pdf|zip)$).*)",
  ],
};

```


## `next.config.mjs`

```mjs
/** @type {import('next').NextConfig} */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host
  : "*.supabase.co";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.youtube.com https://player.vimeo.com`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  `font-src 'self' https://fonts.gstatic.com`,
  `img-src 'self' data: blob: https://i.ytimg.com https://*.ytimg.com`,
  `media-src 'self' blob: https://*.youtube.com https://*.googlevideo.com https://player.vimeo.com`,
  `connect-src 'self' ${supabaseHost} https://*.supabase.co wss://*.supabase.co https://www.youtube.com https://player.vimeo.com`,
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;

```


## `package.json`

```json
{
  "name": "forgeline-academy",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "framer-motion": "^11.15.0",
    "lucide-react": "^0.468.0",
    "next": "^14.2.21",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.15.0",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@types/node": "^20.17.10",
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "autoprefixer": "^10.4.20",
    "eslint": "^8.57.1",
    "eslint-config-next": "^14.2.21",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.7.2"
  }
}

```


## `package-lock.json`

```json
{
  "name": "forgeline-academy",
  "version": "0.1.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "forgeline-academy",
      "version": "0.1.0",
      "dependencies": {
        "framer-motion": "^11.15.0",
        "lucide-react": "^0.468.0",
        "next": "^14.2.21",
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "recharts": "^2.15.0",
        "zod": "^4.6.7"
      },
      "devDependencies": {
        "@types/node": "^20.17.10",
        "@types/react": "^18.3.18",
        "@types/react-dom": "^18.3.5",
        "autoprefixer": "^10.4.20",
        "eslint": "^8.57.1",
        "eslint-config-next": "^14.2.21",
        "postcss": "^8.4.49",
        "tailwindcss": "^3.4.17",
        "typescript": "^5.7.2"
      }
    },
    "node_modules/@alloc/quick-lru": {
      "version": "5.3.0",
      "resolved": "https://registry.npmjs.org/@alloc/quick-lru/-/quick-lru-5.3.0.tgz",
      "integrity": "sha512-U4+70Pc5ZS9osnCBCE5Jha/ciHM+Yp+CNMNC/7HvYbNRk1Ldd+f7qO65W5qfhu/TCv+/ozljlXXe9Nj8419DMA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/@babel/runtime": {
      "version": "7.29.17",
      "resolved": "https://registry.npmjs.org/@babel/runtime/-/runtime-7.29.17.tgz",
      "integrity": "sha512-CvlZdpED5dsu21yK0DfpXksJWt1zeW09lY49hp7P9cA5Qedx/QkwEs1PfluSJjijH9i94oT9LmtgGWlPY8ISzw==",
      "license": "MIT",
      "engines": {
        "node": ">=6.9.0"
      }
    },
    "node_modules/@eslint-community/eslint-utils": {
      "version": "4.10.1",
      "resolved": "https://registry.npmjs.org/@eslint-community/eslint-utils/-/eslint-utils-4.10.1.tgz",
      "integrity": "sha512-cuadcxVFE8sDK6iWJbs8Sn0av2Nrh2QSGQhVlBW9AaAHqHwjWsZHT8LJ4hFGPh7ASBV2deFdM7H/DPjulmh8rg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "eslint-visitor-keys": "^3.4.3"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      },
      "peerDependencies": {
        "eslint": "^6.0.0 || ^7.0.0 || >=8.0.0"
      }
    },
    "node_modules/@eslint-community/regexpp": {
      "version": "4.12.4",
      "resolved": "https://registry.npmjs.org/@eslint-community/regexpp/-/regexpp-4.12.4.tgz",
      "integrity": "sha512-1qH3WeISXHFS8P3QI0lntHlMrlfTh1OarxlRbPNDEkSCqoyXC3apBE7MDyRKOL8HpuW48aQtff30wvEFww/4ww==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^12.0.0 || ^14.0.0 || >=16.0.0"
      }
    },
    "node_modules/@eslint/eslintrc": {
      "version": "2.1.4",
      "resolved": "https://registry.npmjs.org/@eslint/eslintrc/-/eslintrc-2.1.4.tgz",
      "integrity": "sha512-269Z39MS6wVJtsoUl10L60WdkhJVdPG24Q4eZTH3nnF6lpvSShEK3wQjDX9JRWAUPvPh7COouPpU9IrqaZFvtQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ajv": "^6.12.4",
        "debug": "^4.3.2",
        "espree": "^9.6.0",
        "globals": "^13.19.0",
        "ignore": "^5.2.0",
        "import-fresh": "^3.2.1",
        "js-yaml": "^4.1.0",
        "minimatch": "^3.1.2",
        "strip-json-comments": "^3.1.1"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/@eslint/js": {
      "version": "8.57.1",
      "resolved": "https://registry.npmjs.org/@eslint/js/-/js-8.57.1.tgz",
      "integrity": "sha512-d9zaMRSTIKDLhctzH12MtXvJKSSUhaHcjV+2Z+GK+EEY7XKpP5yR4x+N3TAcHTcu963nIr+TMcCb4DBCYX1z6Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      }
    },
    "node_modules/@humanwhocodes/config-array": {
      "version": "0.13.0",
      "resolved": "https://registry.npmjs.org/@humanwhocodes/config-array/-/config-array-0.13.0.tgz",
      "integrity": "sha512-DZLEEqFWQFiyK6h5YIeynKx7JlvCYWL0cImfSRXZ9l4Sg2efkFGTuFf6vzXjK1cq6IYkU+Eg/JizXw+TD2vRNw==",
      "deprecated": "Use @eslint/config-array instead",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@humanwhocodes/object-schema": "^2.0.3",
        "debug": "^4.3.1",
        "minimatch": "^3.0.5"
      },
      "engines": {
        "node": ">=10.10.0"
      }
    },
    "node_modules/@humanwhocodes/module-importer": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/@humanwhocodes/module-importer/-/module-importer-1.0.1.tgz",
      "integrity": "sha512-bxveV4V8v5Yb4ncFTT3rPSgZBOpCkjfK0y4oVVVJwIuDVBRMDXrPyXRL988i5ap9m9bnyEEjWfm5WkBmtffLfA==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">=12.22"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/nzakas"
      }
    },
    "node_modules/@humanwhocodes/object-schema": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/@humanwhocodes/object-schema/-/object-schema-2.0.3.tgz",
      "integrity": "sha512-93zYdMES/c1D69yZiKDBj0V24vqNzB/koF26KPaagAfd3P/4gUlh3Dys5ogAK+Exi9QyzlD8x/08Zt7wIKcDcA==",
      "deprecated": "Use @eslint/object-schema instead",
      "dev": true,
      "license": "BSD-3-Clause"
    },
    "node_modules/@isaacs/cliui": {
      "version": "8.0.2",
      "resolved": "https://registry.npmjs.org/@isaacs/cliui/-/cliui-8.0.2.tgz",
      "integrity": "sha512-O8jcjabXaleOG9DQ0+ARXWZBTfnP4WNAqzuiJK7ll44AmxGKv/J2M4TPjxjY3znBCfvBXFzucm1twdyFybFqEA==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "string-width": "^5.1.2",
        "string-width-cjs": "npm:string-width@^4.2.0",
        "strip-ansi": "^7.0.1",
        "strip-ansi-cjs": "npm:strip-ansi@^6.0.1",
        "wrap-ansi": "^8.1.0",
        "wrap-ansi-cjs": "npm:wrap-ansi@^7.0.0"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/@isaacs/cliui/node_modules/ansi-regex": {
      "version": "6.6.0",
      "resolved": "https://registry.npmjs.org/ansi-regex/-/ansi-regex-6.6.0.tgz",
      "integrity": "sha512-XZ5apbzreCbXSKwPjJstu8R0zOi247w3XYwWxtwBXgpZrCyc1Ka7p9/xY0A9/diMewmHbEKz+FIraWaEWjlN5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-regex?sponsor=1"
      }
    },
    "node_modules/@isaacs/cliui/node_modules/strip-ansi": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-7.2.0.tgz",
      "integrity": "sha512-yDPMNjp4WyfYBkHnjIRLfca1i6KMyGCtsVgoKe/z1+6vukgaENdgGBZt+ZmKPc4gavvEZ5OgHfHdrazhgNyG7w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^6.2.2"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/strip-ansi?sponsor=1"
      }
    },
    "node_modules/@isaacs/nonrecursive-glob-match": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@isaacs/nonrecursive-glob-match/-/nonrecursive-glob-match-1.1.0.tgz",
      "integrity": "sha512-GPm/Dbvk5RLmhRnxXIa7nTpK0xtl4E0wj0MslsuNiJ1FIROU+2+9lgUC/dgF7Ey4QCWhfEsgxilMRMCdHPfDfw==",
      "dev": true,
      "license": "BlueOak-1.0.0"
    },
    "node_modules/@jridgewell/gen-mapping": {
      "version": "0.3.13",
      "resolved": "https://registry.npmjs.org/@jridgewell/gen-mapping/-/gen-mapping-0.3.13.tgz",
      "integrity": "sha512-2kkt/7niJ6MgEPxF0bYdQ6etZaA+fQvDcLKckhy1yIQOzaoKjBBjSj63/aLVjYE3qhRt5dvM+uUyfCg6UKCBbA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/sourcemap-codec": "^1.5.0",
        "@jridgewell/trace-mapping": "^0.3.24"
      }
    },
    "node_modules/@jridgewell/resolve-uri": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/@jridgewell/resolve-uri/-/resolve-uri-3.1.3.tgz",
      "integrity": "sha512-lhTtjtoEArWBjismtfS761S9Hlyn+nIZqOZVYoZ1Xn82PMNMVnk+jj/NhC4fAXGTs7ydONcJiR5vyQBTMDu27g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/@jridgewell/sourcemap-codec": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/@jridgewell/sourcemap-codec/-/sourcemap-codec-1.6.0.tgz",
      "integrity": "sha512-T7jf+5zgsZHwNJ4lvQ7/aezbyk0nNX+zJVWpmHA7VYsEx7a7qr5Rg5IbtJFqkgze5Y2sruq1RUY8Q837Od7iFw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@jridgewell/trace-mapping": {
      "version": "0.3.31",
      "resolved": "https://registry.npmjs.org/@jridgewell/trace-mapping/-/trace-mapping-0.3.31.tgz",
      "integrity": "sha512-zzNR+SdQSDJzc8joaeP8QQoCQr8NuYx2dIIytl1QeBEZHJ9uW6hebsrYgbz8hJwUQao3TWCMtmfV8Nu1twOLAw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/resolve-uri": "^3.1.0",
        "@jridgewell/sourcemap-codec": "^1.4.14"
      }
    },
    "node_modules/@next/env": {
      "version": "14.2.35",
      "resolved": "https://registry.npmjs.org/@next/env/-/env-14.2.35.tgz",
      "integrity": "sha512-DuhvCtj4t9Gwrx80dmz2F4t/zKQ4ktN8WrMwOuVzkJfBilwAwGr6v16M5eI8yCuZ63H9TTuEU09Iu2HqkzFPVQ==",
      "license": "MIT"
    },
    "node_modules/@next/eslint-plugin-next": {
      "version": "14.2.35",
      "resolved": "https://registry.npmjs.org/@next/eslint-plugin-next/-/eslint-plugin-next-14.2.35.tgz",
      "integrity": "sha512-Jw9A3ICz2183qSsqwi7fgq4SBPiNfmOLmTPXKvlnzstUwyvBrtySiY+8RXJweNAs9KThb1+bYhZh9XWcNOr2zQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "glob": "10.3.10"
      }
    },
    "node_modules/@next/swc-darwin-arm64": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-darwin-arm64/-/swc-darwin-arm64-14.2.33.tgz",
      "integrity": "sha512-HqYnb6pxlsshoSTubdXKu15g3iivcbsMXg4bYpjL2iS/V6aQot+iyF4BUc2qA/J/n55YtvE4PHMKWBKGCF/+wA==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-darwin-x64": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-darwin-x64/-/swc-darwin-x64-14.2.33.tgz",
      "integrity": "sha512-8HGBeAE5rX3jzKvF593XTTFg3gxeU4f+UWnswa6JPhzaR6+zblO5+fjltJWIZc4aUalqTclvN2QtTC37LxvZAA==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-linux-arm64-gnu": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-gnu/-/swc-linux-arm64-gnu-14.2.33.tgz",
      "integrity": "sha512-JXMBka6lNNmqbkvcTtaX8Gu5by9547bukHQvPoLe9VRBx1gHwzf5tdt4AaezW85HAB3pikcvyqBToRTDA4DeLw==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-linux-arm64-musl": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-musl/-/swc-linux-arm64-musl-14.2.33.tgz",
      "integrity": "sha512-Bm+QulsAItD/x6Ih8wGIMfRJy4G73tu1HJsrccPW6AfqdZd0Sfm5Imhgkgq2+kly065rYMnCOxTBvmvFY1BKfg==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-linux-x64-gnu": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-gnu/-/swc-linux-x64-gnu-14.2.33.tgz",
      "integrity": "sha512-FnFn+ZBgsVMbGDsTqo8zsnRzydvsGV8vfiWwUo1LD8FTmPTdV+otGSWKc4LJec0oSexFnCYVO4hX8P8qQKaSlg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-linux-x64-musl": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-musl/-/swc-linux-x64-musl-14.2.33.tgz",
      "integrity": "sha512-345tsIWMzoXaQndUTDv1qypDRiebFxGYx9pYkhwY4hBRaOLt8UGfiWKr9FSSHs25dFIf8ZqIFaPdy5MljdoawA==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-win32-arm64-msvc": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-win32-arm64-msvc/-/swc-win32-arm64-msvc-14.2.33.tgz",
      "integrity": "sha512-nscpt0G6UCTkrT2ppnJnFsYbPDQwmum4GNXYTeoTIdsmMydSKFz9Iny2jpaRupTb+Wl298+Rh82WKzt9LCcqSQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-win32-ia32-msvc": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-win32-ia32-msvc/-/swc-win32-ia32-msvc-14.2.33.tgz",
      "integrity": "sha512-pc9LpGNKhJ0dXQhZ5QMmYxtARwwmWLpeocFmVG5Z0DzWq5Uf0izcI8tLc+qOpqxO1PWqZ5A7J1blrUIKrIFc7Q==",
      "cpu": [
        "ia32"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@next/swc-win32-x64-msvc": {
      "version": "14.2.33",
      "resolved": "https://registry.npmjs.org/@next/swc-win32-x64-msvc/-/swc-win32-x64-msvc-14.2.33.tgz",
      "integrity": "sha512-nOjfZMy8B94MdisuzZo9/57xuFVLHJaDj5e/xrduJp9CV2/HrfxTRH2fbyLe+K9QT41WBLUd4iXX3R7jBp0EUg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/@nodelib/fs.scandir": {
      "version": "2.1.5",
      "resolved": "https://registry.npmjs.org/@nodelib/fs.scandir/-/fs.scandir-2.1.5.tgz",
      "integrity": "sha512-vq24Bq3ym5HEQm2NKCr3yXDwjc7vTsEThRDnkp2DK9p1uqLR+DHurm/NOTo0KG7HYHU7eppKZj3MyqYuMBf62g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@nodelib/fs.stat": "2.0.5",
        "run-parallel": "^1.1.9"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/@nodelib/fs.stat": {
      "version": "2.0.5",
      "resolved": "https://registry.npmjs.org/@nodelib/fs.stat/-/fs.stat-2.0.5.tgz",
      "integrity": "sha512-RkhPPp2zrqDAQA/2jNhnztcPAlv64XdhIp7a7454A5ovI7Bukxgt7MX7udwAu3zg1DcpPU0rz3VV1SeaqvY4+A==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/@nodelib/fs.walk": {
      "version": "1.2.8",
      "resolved": "https://registry.npmjs.org/@nodelib/fs.walk/-/fs.walk-1.2.8.tgz",
      "integrity": "sha512-oGB+UxlgWcgQkgwo8GcEGwemoTFt3FIO9ababBmaGwXIoBKZ+GTy0pP185beGg7Llih/NSHSV2XAs1lnznocSg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@nodelib/fs.scandir": "2.1.5",
        "fastq": "^1.6.0"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/@nolyfill/is-core-module": {
      "version": "1.0.39",
      "resolved": "https://registry.npmjs.org/@nolyfill/is-core-module/-/is-core-module-1.0.39.tgz",
      "integrity": "sha512-nn5ozdjYQpUCZlWGuxcJY/KpxkWQs4DcbMCmKojjyrYDEAGy4Ce19NN4v5MduafTwJlbKc99UA8YhSVqq9yPZA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12.4.0"
      }
    },
    "node_modules/@pkgjs/parseargs": {
      "version": "0.11.0",
      "resolved": "https://registry.npmjs.org/@pkgjs/parseargs/-/parseargs-0.11.0.tgz",
      "integrity": "sha512-+1VkjdD0QBLPodGrJUeqarH8VAIvQODIbwh9XpP5Syisf7YoQgsJKPNFoqqLQlu+VQ/tVSshMR6loPMn8U+dPg==",
      "dev": true,
      "license": "MIT",
      "optional": true,
      "engines": {
        "node": ">=14"
      }
    },
    "node_modules/@rtsao/scc": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@rtsao/scc/-/scc-1.1.0.tgz",
      "integrity": "sha512-zt6OdqaDoOnJ1ZYsCYGt9YmWzDXl4vQdKTyJev62gFhRGKdx7mcT54V9KIjg+d2wi9EXsPvAPKe7i7WjfVWB8g==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@rushstack/eslint-patch": {
      "version": "1.16.1",
      "resolved": "https://registry.npmjs.org/@rushstack/eslint-patch/-/eslint-patch-1.16.1.tgz",
      "integrity": "sha512-TvZbIpeKqGQQ7X0zSCvPH9riMSFQFSggnfBjFZ1mEoILW+UuXCKwOoPcgjMwiUtRqFZ8jWhPJc4um14vC6I4ag==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@swc/counter": {
      "version": "0.1.3",
      "resolved": "https://registry.npmjs.org/@swc/counter/-/counter-0.1.3.tgz",
      "integrity": "sha512-e2BR4lsJkkRlKZ/qCHPw9ZaSxc0MVUd7gtbtaB7aMvHeJVYe8sOB8DBZkP2DtISHGSku9sCK6T6cnY0CtXrOCQ==",
      "license": "Apache-2.0"
    },
    "node_modules/@swc/helpers": {
      "version": "0.5.5",
      "resolved": "https://registry.npmjs.org/@swc/helpers/-/helpers-0.5.5.tgz",
      "integrity": "sha512-KGYxvIOXcceOAbEk4bi/dVLEK9z8sZ0uBB3Il5b1rhfClSpcX0yfRO0KmTkqR2cnQDymwLB+25ZyMzICg/cm/A==",
      "license": "Apache-2.0",
      "dependencies": {
        "@swc/counter": "^0.1.3",
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@types/d3-array": {
      "version": "3.2.2",
      "resolved": "https://registry.npmjs.org/@types/d3-array/-/d3-array-3.2.2.tgz",
      "integrity": "sha512-hOLWVbm7uRza0BYXpIIW5pxfrKe0W+D5lrFiAEYR+pb6w3N2SwSMaJbXdUfSEv+dT4MfHBLtn5js0LAWaO6otw==",
      "license": "MIT"
    },
    "node_modules/@types/d3-color": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/@types/d3-color/-/d3-color-3.1.3.tgz",
      "integrity": "sha512-iO90scth9WAbmgv7ogoq57O9YpKmFBbmoEoCHDB2xMBY0+/KVrqAaCDyCE16dUspeOvIxFFRI+0sEtqDqy2b4A==",
      "license": "MIT"
    },
    "node_modules/@types/d3-ease": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/@types/d3-ease/-/d3-ease-3.0.2.tgz",
      "integrity": "sha512-NcV1JjO5oDzoK26oMzbILE6HW7uVXOHLQvHshBUW4UMdZGfiY6v5BeQwh9a9tCzv+CeefZQHJt5SRgK154RtiA==",
      "license": "MIT"
    },
    "node_modules/@types/d3-interpolate": {
      "version": "3.0.4",
      "resolved": "https://registry.npmjs.org/@types/d3-interpolate/-/d3-interpolate-3.0.4.tgz",
      "integrity": "sha512-mgLPETlrpVV1YRJIglr4Ez47g7Yxjl1lj7YKsiMCb27VJH9W8NVM6Bb9d8kkpG/uAQS5AmbA48q2IAolKKo1MA==",
      "license": "MIT",
      "dependencies": {
        "@types/d3-color": "*"
      }
    },
    "node_modules/@types/d3-path": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/@types/d3-path/-/d3-path-3.1.1.tgz",
      "integrity": "sha512-VMZBYyQvbGmWyWVea0EHs/BwLgxc+MKi1zLDCONksozI4YJMcTt8ZEuIR4Sb1MMTE8MMW49v0IwI5+b7RmfWlg==",
      "license": "MIT"
    },
    "node_modules/@types/d3-scale": {
      "version": "4.0.9",
      "resolved": "https://registry.npmjs.org/@types/d3-scale/-/d3-scale-4.0.9.tgz",
      "integrity": "sha512-dLmtwB8zkAeO/juAMfnV+sItKjlsw2lKdZVVy6LRr0cBmegxSABiLEpGVmSJJ8O08i4+sGR6qQtb6WtuwJdvVw==",
      "license": "MIT",
      "dependencies": {
        "@types/d3-time": "*"
      }
    },
    "node_modules/@types/d3-shape": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/@types/d3-shape/-/d3-shape-3.2.0.tgz",
      "integrity": "sha512-kVd74ta9eof3eJOvbNd1vGKS/XERRyQbT26Og63hIsvDO84cjD5gEOhsXf26w3FSoNlPVz84DOFcKv/oou+fMw==",
      "license": "MIT",
      "dependencies": {
        "@types/d3-path": "*"
      }
    },
    "node_modules/@types/d3-time": {
      "version": "3.0.4",
      "resolved": "https://registry.npmjs.org/@types/d3-time/-/d3-time-3.0.4.tgz",
      "integrity": "sha512-yuzZug1nkAAaBlBBikKZTgzCeA+k1uy4ZFwWANOfKw5z5LRhV0gNA7gNkKm7HoK+HRN0wX3EkxGk0fpbWhmB7g==",
      "license": "MIT"
    },
    "node_modules/@types/d3-timer": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/@types/d3-timer/-/d3-timer-3.0.2.tgz",
      "integrity": "sha512-Ps3T8E8dZDam6fUyNiMkekK3XUsaUEik+idO9/YjPtfj2qruF8tFBXS7XhtE4iIXBLxhmLjP3SXpLhVf21I9Lw==",
      "license": "MIT"
    },
    "node_modules/@types/json5": {
      "version": "0.0.29",
      "resolved": "https://registry.npmjs.org/@types/json5/-/json5-0.0.29.tgz",
      "integrity": "sha512-dRLjCWHYg4oaA77cxO64oO+7JwCwnIzkZPdrrC71jQmQtlhM556pwKo5bUzqvZndkVbeFLIIi+9TC40JNF5hNQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@types/node": {
      "version": "20.19.43",
      "resolved": "https://registry.npmjs.org/@types/node/-/node-20.19.43.tgz",
      "integrity": "sha512-6oYBAi5ikg4Pl+kGsoYtawUMBT2zZMCvPNF7pVLnHZfd1zf38DRiWn/gT01RYCdUqkv7Fhr+C9ot4/tb+2sVvA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "undici-types": "~6.21.0"
      }
    },
    "node_modules/@types/prop-types": {
      "version": "15.7.15",
      "resolved": "https://registry.npmjs.org/@types/prop-types/-/prop-types-15.7.15.tgz",
      "integrity": "sha512-F6bEyamV9jKGAFBEmlQnesRPGOQqS2+Uwi0Em15xenOxHaf2hv6L8YCVn3rPdPJOiJfPiCnLIRyvwVaqMY3MIw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@types/react": {
      "version": "18.3.32",
      "resolved": "https://registry.npmjs.org/@types/react/-/react-18.3.32.tgz",
      "integrity": "sha512-hKTeN+STHjfr2eS1uLImPsGpmIQD5SD8DUTQ+14zSne5CTwRpYh25ggOKG/pFIs2r0JmNYrSv4ZqIL07ipSvOA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@types/prop-types": "*",
        "csstype": "^3.2.2"
      }
    },
    "node_modules/@types/react-dom": {
      "version": "18.3.7",
      "resolved": "https://registry.npmjs.org/@types/react-dom/-/react-dom-18.3.7.tgz",
      "integrity": "sha512-MEe3UeoENYVFXzoXEWsvcpg6ZvlrFNlOQ7EOsvhI3CfAXwzPfO8Qwuxd40nepsYKqyyVQnTdEfv68q91yLcKrQ==",
      "dev": true,
      "license": "MIT",
      "peerDependencies": {
        "@types/react": "^18.0.0"
      }
    },
    "node_modules/@typescript-eslint/eslint-plugin": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/eslint-plugin/-/eslint-plugin-8.75.0.tgz",
      "integrity": "sha512-v5P+L8ewNJEfnuJ7wxiSeBGsMc+iExY2nqAk5Yc57VPWBtZTh6PpNvnUlZ+KqqeWGPKjOe6S+aHkZVePCzrA/Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@eslint-community/regexpp": "^4.12.2",
        "@typescript-eslint/scope-manager": "8.75.0",
        "@typescript-eslint/type-utils": "8.75.0",
        "@typescript-eslint/utils": "8.75.0",
        "@typescript-eslint/visitor-keys": "8.75.0",
        "ignore": "^7.0.5",
        "natural-compare": "^1.4.0",
        "ts-api-utils": "^2.5.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "@typescript-eslint/parser": "^8.75.0",
        "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/eslint-plugin/node_modules/ignore": {
      "version": "7.0.17",
      "resolved": "https://registry.npmjs.org/ignore/-/ignore-7.0.17.tgz",
      "integrity": "sha512-0c3zcBRlWmcKhcIQWckzkYncJRv5HHB8O32wO/FcWL8DDXWDJgiEF6SX9ThbTv5h/eZ+xJK+VvDjjQ+cQJhp3Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 4"
      }
    },
    "node_modules/@typescript-eslint/parser": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/parser/-/parser-8.75.0.tgz",
      "integrity": "sha512-mhMAw99nJSrdPR+UWSy7UDvBGpfMGE9hPujCEY1vmYKj4QHos5numYOkRn+5qRmHyKX5LVjBtHVNZZNU+rmHJQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/scope-manager": "8.75.0",
        "@typescript-eslint/types": "8.75.0",
        "@typescript-eslint/typescript-estree": "8.75.0",
        "@typescript-eslint/visitor-keys": "8.75.0",
        "debug": "^4.4.3"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/project-service": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/project-service/-/project-service-8.75.0.tgz",
      "integrity": "sha512-3D9zcinMobQCS9X/hdSJORXEgdzG57172peZak1I3bJiHQaZqBFyhDWdf+oUUcnOtytrL/vCZGUqGF40QsfEIQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/tsconfig-utils": "^8.75.0",
        "@typescript-eslint/types": "^8.75.0",
        "debug": "^4.4.3"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/scope-manager": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/scope-manager/-/scope-manager-8.75.0.tgz",
      "integrity": "sha512-c3F79eSLeoPUA1fHaazW9yaGGWms685tI776J97YYaQhcf+k5FggeOeQdc8TAkXixsSOMSbwFkCzCG21Dc/xeg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/types": "8.75.0",
        "@typescript-eslint/visitor-keys": "8.75.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@typescript-eslint/tsconfig-utils": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/tsconfig-utils/-/tsconfig-utils-8.75.0.tgz",
      "integrity": "sha512-e5qNxB9FM2WS11K68FG6wG8IOqu7chP+UF8a9iRE3qqUCn3xyJfTYtwV9UGkkjeYnIfRRhEKgAKLUuEJw/Wb5A==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/type-utils": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/type-utils/-/type-utils-8.75.0.tgz",
      "integrity": "sha512-Btuk2h4MGSPwgwssHV7NNwhZMobMD6X37SMsIazKc83g4jDqocXsAlCaR0HZP/ro/pxsleEqpIUujWu7qZRnyQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/types": "8.75.0",
        "@typescript-eslint/typescript-estree": "8.75.0",
        "@typescript-eslint/utils": "8.75.0",
        "debug": "^4.4.3",
        "ts-api-utils": "^2.5.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/types": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/types/-/types-8.75.0.tgz",
      "integrity": "sha512-bDZr54iF5Mv8+sgb4bMmR/mnEDW2MC8Ge0ZtCTWyHNOtNgYWrV4QzJsw6/pTXmpduX6TSKKExuX/ylh4rFIePg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@typescript-eslint/typescript-estree": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/typescript-estree/-/typescript-estree-8.75.0.tgz",
      "integrity": "sha512-/YV664D7yeU8cQDrEFZTBJQYJVHcCBS1KF5SvpxBdrLlSxC1Y/UYFZ63sg5EvsKa4ttmyVtWJ6esDn0oiShwiw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/project-service": "8.75.0",
        "@typescript-eslint/tsconfig-utils": "8.75.0",
        "@typescript-eslint/types": "8.75.0",
        "@typescript-eslint/visitor-keys": "8.75.0",
        "debug": "^4.4.3",
        "minimatch": "^11.0.1",
        "semver": "^7.7.3",
        "tinyglobby": "^0.2.15",
        "ts-api-utils": "^2.5.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "@typescript/native": "npm:typescript@>=7.1.0-dev.20261009.1 || >=7.1.0-beta <7.1.0-dev",
        "typescript": ">=4.8.4 <6.1.0"
      },
      "peerDependenciesMeta": {
        "@typescript/native": {
          "optional": true
        }
      }
    },
    "node_modules/@typescript-eslint/typescript-estree/node_modules/balanced-match": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/balanced-match/-/balanced-match-4.0.4.tgz",
      "integrity": "sha512-BLrgEcRTwX2o6gGxGOCNyMvGSp35YofuYzw9h1IMTRmKqttAZZVU67bdb9Pr2vUHA8+j3i2tJfjO6C6+4myGTA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "18 || 20 || >=22"
      }
    },
    "node_modules/@typescript-eslint/typescript-estree/node_modules/brace-expansion": {
      "version": "5.1.4",
      "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.4.tgz",
      "integrity": "sha512-67xbBmHsLUybwUsV3GakzDq/IcaE7bdwqj3BVasf47RkxthHS8jWUTDVydoODGiIUJbsgqDlII9SAIA83YlfHQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "balanced-match": "^4.0.2"
      },
      "engines": {
        "node": "20 || >=22"
      }
    },
    "node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch": {
      "version": "11.0.12",
      "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.12.tgz",
      "integrity": "sha512-dGyog28vhmnAFXZovYZ1g2HRZoWBXiVSkNSttBGkPU/1u33JN7ZX/iY+xsXbrDcTkkFfeG9kLrJ89IuHZvoxRg==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "dependencies": {
        "@isaacs/nonrecursive-glob-match": "^1.1.0",
        "brace-expansion": "^5.0.12"
      },
      "engines": {
        "node": "20 || >=22"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/@typescript-eslint/utils": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/utils/-/utils-8.75.0.tgz",
      "integrity": "sha512-VEYPv7w9qaqhXWmrueSMdKvlMUyPKYzXuIaJNQsns/l/fcS/2mZ3RmL1RyW9fnO3Q+odgu7SF/Qv1idQigaAlQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@eslint-community/eslint-utils": "^4.9.1",
        "@typescript-eslint/scope-manager": "8.75.0",
        "@typescript-eslint/types": "8.75.0",
        "@typescript-eslint/typescript-estree": "8.75.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/visitor-keys": {
      "version": "8.75.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/visitor-keys/-/visitor-keys-8.75.0.tgz",
      "integrity": "sha512-uuz/zMKujKQzgU4k5ehS/H85l1tWgRq6W4Lk2YsQqPeNwM4YuiP1ri/jlhow3UZvGOdbVuphzKLojMml5YTEJQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/types": "8.75.0",
        "eslint-visitor-keys": "^5.0.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@typescript-eslint/visitor-keys/node_modules/eslint-visitor-keys": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/eslint-visitor-keys/-/eslint-visitor-keys-5.0.1.tgz",
      "integrity": "sha512-tD40eHxA35h0PEIZNeIjkHoDR4YjjJp34biM0mDvplBe//mB+IHCqHDGV7pxF+7MklTvighcCPPZC7ynWyjdTA==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/@ungap/structured-clone": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/@ungap/structured-clone/-/structured-clone-1.4.0.tgz",
      "integrity": "sha512-1mEZtMKPM09vDmQt5y7YvmN2+DFTP7Tg0EWXdic8/C6VRnpb33e4ghisCIE3WZjsE2N8mf+QV1Zqh7ZFYLWInQ==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/@unrs/resolver-binding-android-arm-eabi": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-android-arm-eabi/-/resolver-binding-android-arm-eabi-1.13.0.tgz",
      "integrity": "sha512-60E5mvmIiW+i1E/HYeSX4iE4A8s9NJSGYPu7UM0DJght1c2tTkWwuyDyAwzsEXhKM/XbbndfnTiXdfrf27d2hw==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ]
    },
    "node_modules/@unrs/resolver-binding-android-arm64": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-android-arm64/-/resolver-binding-android-arm64-1.13.0.tgz",
      "integrity": "sha512-qlh/JR3Tuy1cJ7xtf5pR4ykvLiK6os7X7EL2+zXZbrVc/s+yB8DoFdQrCAW9/a2TOxPVbR7QVNpkPWh7UWIsEQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ]
    },
    "node_modules/@unrs/resolver-binding-darwin-arm64": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-darwin-arm64/-/resolver-binding-darwin-arm64-1.13.0.tgz",
      "integrity": "sha512-yynnnnJXUC99WeD1GfvuXPKsKNfvgzGYC2eRayFnUfsHVROjqrbFOkFQLZiSx1H8+PLy5BzU8vqyPyLqbRfeBQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@unrs/resolver-binding-darwin-x64": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-darwin-x64/-/resolver-binding-darwin-x64-1.13.0.tgz",
      "integrity": "sha512-t8PXE0Ip9tmGyhRlfVsnEbzGM5iSvJIeNIXciUACjzpg0mmPs13fGv2x7W8sBa0S8zbIiohxKXS9fL/LXW/ERQ==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@unrs/resolver-binding-freebsd-x64": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-freebsd-x64/-/resolver-binding-freebsd-x64-1.13.0.tgz",
      "integrity": "sha512-qdtl9GDWDoDx6rhzF4RU5SJutV3lcLOiTiyqD6nBxYfEO6lAgLNukfrA+HJ2u2OiyWvV8JW5iEWD3LoONw7lYA==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-arm-gnueabihf": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-arm-gnueabihf/-/resolver-binding-linux-arm-gnueabihf-1.13.0.tgz",
      "integrity": "sha512-VrMUVwdrScTarsh4B6aUhTtziUavSlglo4Hi8XZ6CpAe4+j3nquY+XoP+tYkiSBDsXZ8386ne4pv4YYYBNi02w==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-arm-musleabihf": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-arm-musleabihf/-/resolver-binding-linux-arm-musleabihf-1.13.0.tgz",
      "integrity": "sha512-zSbTVwaxiTC+zYJ9xVNTC6c+BYO/kOV/odcTI3bHuFFXa+XmjLoUkb/8UxsZeU5YF4K000m17wrXoTblNWuzOg==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-arm64-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-arm64-gnu/-/resolver-binding-linux-arm64-gnu-1.13.0.tgz",
      "integrity": "sha512-Z/Rax87moZHsuvJ8awdfP+zrMlsCt3d7mggUPIiPe32KpeagimyzJWnZSMQoV67an9uVQghyh92Pc0VprITnYA==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-arm64-musl": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-arm64-musl/-/resolver-binding-linux-arm64-musl-1.13.0.tgz",
      "integrity": "sha512-oUzXz8hNvFLNEAag8lBKJe1euiV2dmGHAR+eQ5fNpsZO0F1K7IMRb4J6pqYsd7uLMRQNPiu5A1WKUJHbFLWbbw==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-loong64-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-loong64-gnu/-/resolver-binding-linux-loong64-gnu-1.13.0.tgz",
      "integrity": "sha512-BxhGYvZBg0YrvNOeSEGR3eNklwXYy0mUJk7oeGJvZoQMKM68zYvbbf52+fQI3Le4X0fW276FTKIoTwjpMob80A==",
      "cpu": [
        "loong64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-loong64-musl": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-loong64-musl/-/resolver-binding-linux-loong64-musl-1.13.0.tgz",
      "integrity": "sha512-nZcIuup9Ar3gAlqoZfX/KW6x83TMI11tLpCjldZG5M1KeY8qNUPNJJ71+sPvG8HMBpoh+ix1pAm5gkMFvcSAcQ==",
      "cpu": [
        "loong64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-ppc64-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-ppc64-gnu/-/resolver-binding-linux-ppc64-gnu-1.13.0.tgz",
      "integrity": "sha512-AG6AgdDrkRNjAPwD/cftFJGgZUWCiJX+E8vpYCDEnwFHLTHZ7ppBiU6/vyPPwrfjcPUPQCDbbxE/eZUXsx49jQ==",
      "cpu": [
        "ppc64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-riscv64-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-riscv64-gnu/-/resolver-binding-linux-riscv64-gnu-1.13.0.tgz",
      "integrity": "sha512-6vOqYGcAmzpRWpUURWutzvpf1qJ6eOu5cfYObdtPJnzZ0+Kw4cw+ZkZJqIYEh8fPuTBwSYDL/FwlUhma1G/JVQ==",
      "cpu": [
        "riscv64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-riscv64-musl": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-riscv64-musl/-/resolver-binding-linux-riscv64-musl-1.13.0.tgz",
      "integrity": "sha512-4HeIn0S2KVUowK0A+EweXrDvZ8CKHEfTtif0kx9vt3ORNsqcXNFFIFnHE0tizma3/Gt5OGrU2ovYNuj+D/bN4g==",
      "cpu": [
        "riscv64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-s390x-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-s390x-gnu/-/resolver-binding-linux-s390x-gnu-1.13.0.tgz",
      "integrity": "sha512-JfkvqY7NZbxyhexLE+g6Z8Hsx4utHOGaVazAVghPiBn8Upw2iERZPpKYnW1FBVU4WStv/BiIsoK/Muke0E7asA==",
      "cpu": [
        "s390x"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-x64-gnu": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-x64-gnu/-/resolver-binding-linux-x64-gnu-1.13.0.tgz",
      "integrity": "sha512-iwjLeVdZo/8v5OKAeRIC+4VQV045t1EPZr5B/AVLgUQ04IdtNthWzg6not2cNjZgH2gHpSf4fOXMmN83aLO1FA==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-linux-x64-musl": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-linux-x64-musl/-/resolver-binding-linux-x64-musl-1.13.0.tgz",
      "integrity": "sha512-TOh1fqOjyq1OPoht3BDLd7Y+HeMJRwd5g2VNmCQclknEbjp4py5GFRmT4L/rOybF5Af8q0LT9zHs2WGkwlqtrw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@unrs/resolver-binding-openharmony-arm64": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-openharmony-arm64/-/resolver-binding-openharmony-arm64-1.13.0.tgz",
      "integrity": "sha512-3T2MNtF2dd1yjaXCVqrsi+/3VZeksEzU1hygPzqqkBLVVjn+2iJzXEkxxCKIVFrWnpmEbazeHJp/ruYD0RUVWA==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "openharmony"
      ]
    },
    "node_modules/@unrs/resolver-binding-win32-arm64-msvc": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-win32-arm64-msvc/-/resolver-binding-win32-arm64-msvc-1.13.0.tgz",
      "integrity": "sha512-hKWfSLiN3L4cIxg0jrpyP/66AXLTcyD37jmSn//rGdOUYGlizYxTEFdJ+GZbp2NnaML3YS/A73nCysze8FaJdg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@unrs/resolver-binding-win32-ia32-msvc": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-win32-ia32-msvc/-/resolver-binding-win32-ia32-msvc-1.13.0.tgz",
      "integrity": "sha512-N4gDKkDoiyIQEcn3vTqe2ksRxUAtBvQ8c5TiT+WonSa6FHgCAY5+RggnZ134hXJoRj57JEjv4/m+i/pAKHWrTQ==",
      "cpu": [
        "ia32"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@unrs/resolver-binding-win32-x64-msvc": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/@unrs/resolver-binding-win32-x64-msvc/-/resolver-binding-win32-x64-msvc-1.13.0.tgz",
      "integrity": "sha512-DpLMlAqlrk4zBVK3DiDjwKD0oq7pZNy+8BiIBRuByqb6dm5jsdoLMhIiyh/xR7+WejaW/1Ui+XgbgMNa4+zWJg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/acorn": {
      "version": "8.19.2",
      "resolved": "https://registry.npmjs.org/acorn/-/acorn-8.19.2.tgz",
      "integrity": "sha512-UlXz1bm+5jr58+6wbIbp2doUeFW8j+aQzLQjdP5o3jymYJ4GzQcYgqEKrMXG+4GSaQ3UB6pF6TmtxQwLmLq6gA==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "acorn": "bin/acorn"
      },
      "engines": {
        "node": ">=0.4.0"
      }
    },
    "node_modules/acorn-jsx": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/acorn-jsx/-/acorn-jsx-5.3.2.tgz",
      "integrity": "sha512-rq9s+JNhf0IChjtDXxllJ7g41oZk5SlXtp0LHwyA5cejwn7vKmKp4pPri6YEePv2PU65sAsegbXtIinmDFDXgQ==",
      "dev": true,
      "license": "MIT",
      "peerDependencies": {
        "acorn": "^6.0.0 || ^7.0.0 || ^8.0.0"
      }
    },
    "node_modules/ajv": {
      "version": "6.15.0",
      "resolved": "https://registry.npmjs.org/ajv/-/ajv-6.15.0.tgz",
      "integrity": "sha512-fgFx7Hfoq60ytK2c7DhnF8jIvzYgOMxfugjLOSMHjLIPgenqa7S7oaagATUq99mV6IYvN2tRmC0wnTYX6iPbMw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fast-deep-equal": "^3.1.1",
        "fast-json-stable-stringify": "^2.0.0",
        "json-schema-traverse": "^0.4.1",
        "uri-js": "^4.2.2"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/epoberezkin"
      }
    },
    "node_modules/ansi-regex": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/ansi-regex/-/ansi-regex-5.0.1.tgz",
      "integrity": "sha512-quJQXlTSUGL2LH9SUXo8VwsY4soanhgo6LNSm84E1LBcE8s3O0wpdiRzyR9z/ZZJMlMWv37qOOb9pdJlMUEKFQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/ansi-styles": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/ansi-styles/-/ansi-styles-4.3.0.tgz",
      "integrity": "sha512-zbB9rCJAT1rbjiVDb2hqKFHNYLxgtk8NURxZ3IZwD3F6NtxbXZQCnnSi1Lkx+IDohdPlFp222wVALIheZJQSEg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "color-convert": "^2.0.1"
      },
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-styles?sponsor=1"
      }
    },
    "node_modules/any-promise": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/any-promise/-/any-promise-1.3.0.tgz",
      "integrity": "sha512-7UvmKalWRt1wgjL1RrGxoSJW/0QZFIegpeGvZG9kjp8vrRu55XTHbwnqq2GpXm9uLbcuhxm3IqX9OB4MZR1b2A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/anymatch": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/anymatch/-/anymatch-3.1.3.tgz",
      "integrity": "sha512-KMReFUr0B4t+D+OBkjR3KYqvocp2XaSzO55UcB6mgQMd3KbcE+mWTyvVV7D/zsdEbNnV6acZUutkiHQXvTr1Rw==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "normalize-path": "^3.0.0",
        "picomatch": "^2.0.4"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/arg": {
      "version": "5.0.2",
      "resolved": "https://registry.npmjs.org/arg/-/arg-5.0.2.tgz",
      "integrity": "sha512-PYjyFOLKQ9y57JvQ6QLo8dAgNqswh8M1RMJYdQduT6xbWSgK36P/Z/v+p888pM69jMMfS8Xd8F6I1kQ/I9HUGg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/argparse": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/argparse/-/argparse-2.0.1.tgz",
      "integrity": "sha512-8+9WqebbFzpX9OR+Wa6O29asIogeRMzcGtAINdpMHHyAg10f05aSFVBbcEqGf/PXw1EjAZ+q2/bEBg3DvurK3Q==",
      "dev": true,
      "license": "Python-2.0"
    },
    "node_modules/aria-query": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/aria-query/-/aria-query-5.3.2.tgz",
      "integrity": "sha512-COROpnaoap1E2F000S62r6A60uHZnmlvomhfyT2DlTcrY1OrBKn2UhH7qn5wTC9zMvD0AY7csdPSNwKP+7WiQw==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/array-buffer-byte-length": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/array-buffer-byte-length/-/array-buffer-byte-length-1.0.2.tgz",
      "integrity": "sha512-LHE+8BuR7RYGDKvnrmcuSq3tDcKv9OFEXQt/HpbZhY7V6h0zlUXutnAD82GiFx9rdieCMjkvtcsPqBwgUl1Iiw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "is-array-buffer": "^3.0.5"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array-includes": {
      "version": "3.2.1",
      "resolved": "https://registry.npmjs.org/array-includes/-/array-includes-3.2.1.tgz",
      "integrity": "sha512-3/zQwkimM59S0dY6QQ+OUw+vrmarJifYz7gSXHY831R7WyWF7rJ4xvzuEL7cj2KEczv4vCtFQNZeThPDmAo02w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.24.2",
        "es-object-atoms": "^1.1.2",
        "es-shim-unscopables": "^1.1.0",
        "is-string": "^1.1.1",
        "math-intrinsics": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array.prototype.findlast": {
      "version": "1.2.5",
      "resolved": "https://registry.npmjs.org/array.prototype.findlast/-/array.prototype.findlast-1.2.5.tgz",
      "integrity": "sha512-CVvd6FHg1Z3POpBLxO6E6zr+rSKEQ9L6rZHAaY7lLfhKsWYUBBOuMs0e9o24oopj6H+geRCX0YJ+TJLBK2eHyQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.2",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.0.0",
        "es-shim-unscopables": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array.prototype.findlastindex": {
      "version": "1.2.6",
      "resolved": "https://registry.npmjs.org/array.prototype.findlastindex/-/array.prototype.findlastindex-1.2.6.tgz",
      "integrity": "sha512-F/TKATkzseUExPlfvmwQKGITM3DGTK+vkAsCZoDc5daVygbJBnjEUCbgkAvVFsgfXfX4YIqZ/27G3k3tdXrTxQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.9",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.1",
        "es-shim-unscopables": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array.prototype.flat": {
      "version": "1.3.3",
      "resolved": "https://registry.npmjs.org/array.prototype.flat/-/array.prototype.flat-1.3.3.tgz",
      "integrity": "sha512-rwG/ja1neyLqCuGZ5YYrznA62D4mZXg0i1cIskIUKSiqF3Cje9/wXAls9B9s1Wa2fomMsIv8czB8jZcPmxCXFg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.5",
        "es-shim-unscopables": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array.prototype.flatmap": {
      "version": "1.3.3",
      "resolved": "https://registry.npmjs.org/array.prototype.flatmap/-/array.prototype.flatmap-1.3.3.tgz",
      "integrity": "sha512-Y7Wt51eKJSyi80hFrJCePGGNo5ktJCslFuboqJsbf57CCPcm5zztluPlc4/aD8sWsKvlwatezpV4U1efk8kpjg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.5",
        "es-shim-unscopables": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/array.prototype.tosorted": {
      "version": "1.1.4",
      "resolved": "https://registry.npmjs.org/array.prototype.tosorted/-/array.prototype.tosorted-1.1.4.tgz",
      "integrity": "sha512-p6Fx8B7b7ZhL/gmUsAy0D15WhvDccw3mnGNbZpi3pmeJdxtWsj2jEaI4Y6oo3XiHfzuSgPwKc04MYt6KgvC/wA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.3",
        "es-errors": "^1.3.0",
        "es-shim-unscopables": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/arraybuffer.prototype.slice": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/arraybuffer.prototype.slice/-/arraybuffer.prototype.slice-1.0.4.tgz",
      "integrity": "sha512-BNoCY6SXXPQ7gF2opIP4GBE+Xw7U+pHMYKuzjgCN3GwiaIR09UUeKfheyIry77QtrCBlC0KK0q5/TER/tYh3PQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "array-buffer-byte-length": "^1.0.1",
        "call-bind": "^1.0.8",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.5",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.6",
        "is-array-buffer": "^3.0.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/ast-types-flow": {
      "version": "0.0.8",
      "resolved": "https://registry.npmjs.org/ast-types-flow/-/ast-types-flow-0.0.8.tgz",
      "integrity": "sha512-OH/2E5Fg20h2aPrbe+QL8JZQFko0YZaF+j4mnQ7BGhfavO7OpSLa8a0y9sBwomHdSbkhTS8TQNayBfnW5DwbvQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/async-function": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/async-function/-/async-function-1.0.0.tgz",
      "integrity": "sha512-hsU18Ae8CDTR6Kgu9DYf0EbCr/a5iGL0rytQDobUcdpYOKokk8LEjVphnXkDkgpi0wYVsqrXuP0bZxJaTqdgoA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/autoprefixer": {
      "version": "10.7.1",
      "resolved": "https://registry.npmjs.org/autoprefixer/-/autoprefixer-10.7.1.tgz",
      "integrity": "sha512-31gytPEDUG/d6BMWYKP32EyyLmA0fxcR1sRuLsaOXrxq4qNVFcRLx9SUuWRqqoNzpynlxcyDHvCuOMjnWNJ9mQ==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/autoprefixer"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "browserslist": "^4.29.6",
        "caniuse-lite": "^1.0.30001828",
        "fraction.js": "^5.3.4",
        "picocolors": "^1.1.1",
        "postcss-value-parser": "^4.2.0"
      },
      "bin": {
        "autoprefixer": "bin/autoprefixer"
      },
      "engines": {
        "node": "^10 || ^12 || >=14"
      },
      "peerDependencies": {
        "postcss": "^8.1.0"
      }
    },
    "node_modules/available-typed-arrays": {
      "version": "1.0.7",
      "resolved": "https://registry.npmjs.org/available-typed-arrays/-/available-typed-arrays-1.0.7.tgz",
      "integrity": "sha512-wvUjBtSGN7+7SjNpq/9M2Tg350UZD3q62IFZLbRAR1bSMlCo1ZaeW+BJ+D090e4hIIZLBcTDWe4Mh4jvUDajzQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "possible-typed-array-names": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/axe-core": {
      "version": "4.14.1",
      "resolved": "https://registry.npmjs.org/axe-core/-/axe-core-4.14.1.tgz",
      "integrity": "sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==",
      "dev": true,
      "license": "MPL-2.0",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/axobject-query": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/axobject-query/-/axobject-query-4.1.0.tgz",
      "integrity": "sha512-qIj0G9wZbMGNLjLmg1PT6v2mE9AH2zlnADJD/2tC6E00hgmhUOfEB6greHPAfLRSufHqROIUTkw6E+M3lH0PTQ==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/balanced-match": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/balanced-match/-/balanced-match-1.0.2.tgz",
      "integrity": "sha512-3oSeUO0TMV67hN1AmbXsK4yaqU7tjiHlbxRDZOpH0KW9+CeX4bRAaX0Anxt0tx2MrpRpWwQaPwIlISEJhYU5Pw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/baseline-browser-mapping": {
      "version": "2.11.44",
      "resolved": "https://registry.npmjs.org/baseline-browser-mapping/-/baseline-browser-mapping-2.11.44.tgz",
      "integrity": "sha512-PLpJYAY52EQ4M5wQLvf3P4xUN5YkMKgvSj4blxNwUphH7AqgHzXSscLg1xGVHJp0Q7bWAONvTQ8NjUo3R5ERIw==",
      "dev": true,
      "license": "Apache-2.0",
      "bin": {
        "baseline-browser-mapping": "dist/cli.cjs"
      },
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/binary-extensions": {
      "version": "2.3.0",
      "resolved": "https://registry.npmjs.org/binary-extensions/-/binary-extensions-2.3.0.tgz",
      "integrity": "sha512-Ceh+7ox5qe7LJuLHoY0feh3pHuUDHAcRUeyL2VYghZwfpkNIy/+8Ocg0a3UuSoYzavmylwuLWQOf3hl0jjMMIw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/brace-expansion": {
      "version": "1.1.22",
      "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-1.1.22.tgz",
      "integrity": "sha512-CKLDTuSsN0+r1ThM0WkzzBI7dnPI6xEGfa/JnVYIK9JNBA1N1NyPwXVHor//NKD/y3sDxp764sZdLhFK7pH8XQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "balanced-match": "^1.0.0",
        "concat-map": "0.0.1"
      }
    },
    "node_modules/braces": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/braces/-/braces-3.0.3.tgz",
      "integrity": "sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fill-range": "^7.1.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/browserslist": {
      "version": "4.29.6",
      "resolved": "https://registry.npmjs.org/browserslist/-/browserslist-4.29.6.tgz",
      "integrity": "sha512-CmVVIQ3RVc5HxYEc9X84GvxK/C8C1wH8TlKAiO7uTxF8PDwt7r8t9Qk3J9NkMOVzX5O/HbLv3yzxZg9HPrnI9w==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/browserslist"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/browserslist"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "baseline-browser-mapping": "^2.11.37",
        "caniuse-lite": "^1.0.30001826",
        "electron-to-chromium": "^1.5.486",
        "node-releases": "^2.0.64",
        "update-browserslist-db": "^1.4.0"
      },
      "bin": {
        "browserslist": "cli.js"
      },
      "engines": {
        "node": "^6 || ^7 || ^8 || ^9 || ^10 || ^11 || ^12 || >=13.7"
      }
    },
    "node_modules/busboy": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/busboy/-/busboy-1.6.0.tgz",
      "integrity": "sha512-8SFQbg/0hQ9xy3UNTB0YEnsNBbWfhf7RtnzpL7TkBiTBRfrQ9Fxcnz7VJsleJpyp6rVLvXiuORqjlHi5q+PYuA==",
      "dependencies": {
        "streamsearch": "^1.1.0"
      },
      "engines": {
        "node": ">=10.16.0"
      }
    },
    "node_modules/call-bind": {
      "version": "1.0.9",
      "resolved": "https://registry.npmjs.org/call-bind/-/call-bind-1.0.9.tgz",
      "integrity": "sha512-a/hy+pNsFUTR+Iz8TCJvXudKVLAnz/DyeSUo10I5yvFDQJBFU2s9uqQpoSrJlroHUKoKqzg+epxyP9lqFdzfBQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.2",
        "es-define-property": "^1.0.1",
        "get-intrinsic": "^1.3.0",
        "set-function-length": "^1.2.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/call-bind-apply-helpers": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/call-bind-apply-helpers/-/call-bind-apply-helpers-1.0.2.tgz",
      "integrity": "sha512-Sp1ablJ0ivDkSzjcaJdxEunN5/XvksFJ2sMBFfq6x0ryhQV/2b/KwFe21cMpmHtPOSij8K99/wSfoEuTObmuMQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "function-bind": "^1.1.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/call-bound": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/call-bound/-/call-bound-1.0.4.tgz",
      "integrity": "sha512-+ys997U96po4Kx/ABpBCqhA9EuxJaQWDQg7295H4hBphv3IZg0boBKuwYpt4YXp6MZ5AmZQnU/tyMTlRpaSejg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.2",
        "get-intrinsic": "^1.3.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/callsites": {
      "version": "3.1.0",
      "resolved": "https://registry.npmjs.org/callsites/-/callsites-3.1.0.tgz",
      "integrity": "sha512-P8BjAsXvZS+VIDUI11hHCQEv74YT67YUi5JJFNWIqL235sBmjX4+qx9Muvls5ivyNENctx46xQLQ3aTuE7ssaQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/camelcase-css": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/camelcase-css/-/camelcase-css-2.0.1.tgz",
      "integrity": "sha512-QOSvevhslijgYwRx6Rv7zKdMF8lbRmx+uQGx2+vDc+KI/eBnsy9kit5aj23AgGu3pa4t9AgwbnXWqS+iOY+2aA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/caniuse-lite": {
      "version": "1.0.30001832",
      "resolved": "https://registry.npmjs.org/caniuse-lite/-/caniuse-lite-1.0.30001832.tgz",
      "integrity": "sha512-0KbDOsXFf/+Ix/qEevRwpAiXFlsOzDcLU0dJsM9uc8G4q+6lzuJ60mz0qZoRPmdXD4lrd6Vl5iC1fn1zw8Qgvw==",
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/browserslist"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/caniuse-lite"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "CC-BY-4.0"
    },
    "node_modules/chalk": {
      "version": "4.1.2",
      "resolved": "https://registry.npmjs.org/chalk/-/chalk-4.1.2.tgz",
      "integrity": "sha512-oKnbhFyRIXpUuez8iBMmyEa4nbj4IOQyuhc/wy9kY7/WVPcwIO9VA668Pu8RkO7+0G76SLROeyw9CpQ061i4mA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-styles": "^4.1.0",
        "supports-color": "^7.1.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/chalk/chalk?sponsor=1"
      }
    },
    "node_modules/chokidar": {
      "version": "3.6.0",
      "resolved": "https://registry.npmjs.org/chokidar/-/chokidar-3.6.0.tgz",
      "integrity": "sha512-7VT13fmjotKpGipCW9JEQAusEPE+Ei8nl6/g4FBAmIm0GOOLMua9NDDo/DWp0ZAxCr3cPq5ZpBqmPAQgDda2Pw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "anymatch": "~3.1.2",
        "braces": "~3.0.2",
        "glob-parent": "~5.1.2",
        "is-binary-path": "~2.1.0",
        "is-glob": "~4.0.1",
        "normalize-path": "~3.0.0",
        "readdirp": "~3.6.0"
      },
      "engines": {
        "node": ">= 8.10.0"
      },
      "funding": {
        "url": "https://paulmillr.com/funding/"
      },
      "optionalDependencies": {
        "fsevents": "~2.3.2"
      }
    },
    "node_modules/chokidar/node_modules/glob-parent": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-5.1.2.tgz",
      "integrity": "sha512-AOIgSQCepiJYwP3ARnGx+5VnTu2HBYdzbGP45eLw1vr3zB3vZLeyed1sC9hnbcOc9/SrMyM5RPQrkGz4aS9Zow==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "is-glob": "^4.0.1"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/client-only": {
      "version": "0.0.1",
      "resolved": "https://registry.npmjs.org/client-only/-/client-only-0.0.1.tgz",
      "integrity": "sha512-IV3Ou0jSMzZrd3pZ48nLkT9DA7Ag1pnPzaiQhpW7c3RbcqqzvzzVu+L8gfqMp/8IM2MQtSiqaCxrrcfu8I8rMA==",
      "license": "MIT"
    },
    "node_modules/clsx": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/clsx/-/clsx-2.1.1.tgz",
      "integrity": "sha512-eYm0QWBtUrBWZWG0d386OGAw16Z995PiOVo2B7bjWSbHedGl5e0ZWaq65kOGgUSNesEIDkB9ISbTg/JK9dhCZA==",
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/color-convert": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/color-convert/-/color-convert-2.0.1.tgz",
      "integrity": "sha512-RRECPsj7iu/xb5oKYcsFHSppFNnsj/52OVTRKb4zP5onXwVF3zVmmToNcOfGC+CRDpfK/U584fMg38ZHCaElKQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "color-name": "~1.1.4"
      },
      "engines": {
        "node": ">=7.0.0"
      }
    },
    "node_modules/color-name": {
      "version": "1.1.4",
      "resolved": "https://registry.npmjs.org/color-name/-/color-name-1.1.4.tgz",
      "integrity": "sha512-dOy+3AuW3a2wNbZHIuMZpTcgjGuLU/uBL/ubcZF9OXbDo8ff4O8yVp5Bf0efS8uEoYo5q4Fx7dY9OgQGXgAsQA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/commander": {
      "version": "4.1.1",
      "resolved": "https://registry.npmjs.org/commander/-/commander-4.1.1.tgz",
      "integrity": "sha512-NOKm8xhkzAjzFx8B2v5OAHT+u5pRQc2UCa2Vq9jYL/31o2wi9mxBA7LIFs3sV5VSC49z6pEhfbMULvShKj26WA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/concat-map": {
      "version": "0.0.1",
      "resolved": "https://registry.npmjs.org/concat-map/-/concat-map-0.0.1.tgz",
      "integrity": "sha512-/Srv4dswyQNBfohGpz9o6Yb3Gz3SrUDqBH5rTuhGR7ahtlbYKnVxw2bCFMRljaA7EXHaXZ8wsHdodFvbkhKmqg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/cross-spawn": {
      "version": "7.1.2",
      "resolved": "https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz",
      "integrity": "sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "path-key": "^3.1.0",
        "shebang-command": "^2.0.0",
        "which": "^2.0.1"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/csstype": {
      "version": "3.2.4",
      "resolved": "https://registry.npmjs.org/csstype/-/csstype-3.2.4.tgz",
      "integrity": "sha512-PoKaoPzQapnEoqUSnHx1u6W6ku8CVEgKsnpmmzU3m1nwkidpPBQ8V/Zq2+bWNrsOKoKLwTGdbx6xF7BXP1zLVQ==",
      "license": "MIT"
    },
    "node_modules/d3-array": {
      "version": "3.2.5",
      "resolved": "https://registry.npmjs.org/d3-array/-/d3-array-3.2.5.tgz",
      "integrity": "sha512-Th8qGXoBalmWsstpkuhmBuTsBQIFqYOJtjlBvNVvBfJ8E3uYusBUwUR8HU20U0qKKQkgCvKyR1YjiozWadk5QA==",
      "license": "ISC",
      "dependencies": {
        "internmap": "1 - 2"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-color": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/d3-color/-/d3-color-3.1.1.tgz",
      "integrity": "sha512-lfab8x0Bj0UO7SNsY8dZSbNIA6ipbkE3X0NG9nqjCu6CfCHZseuDnOSJY7hidKrjpP++i1M2qT+FlAdPKYRilA==",
      "license": "ISC",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-ease": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/d3-ease/-/d3-ease-3.0.2.tgz",
      "integrity": "sha512-B5znKqRmKROAN4oHWQ50W/qisVjA9GXh2WMsVKdFVp4DxWmcrOsweqgUOUVsv5th96kwaZlokU6SlV4J3gak1w==",
      "license": "BSD-3-Clause",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-format": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/d3-format/-/d3-format-3.1.3.tgz",
      "integrity": "sha512-+F+/49swqmGuQJmSKnVMIDH/QkEFV5li9QRj0xm/KhyAUBv099O5PrvpQFxBp24PYph17Mnvt9mjKQV0ii0nMA==",
      "license": "ISC",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-interpolate": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/d3-interpolate/-/d3-interpolate-3.0.2.tgz",
      "integrity": "sha512-IRzGU62DtxhvsnSTWMQIdnoZ6gA+BCWwBon1EJI6SjoN595799b6z/QRBzXfFhE8iupUPp3042yBNo0STPqnzQ==",
      "license": "ISC",
      "dependencies": {
        "d3-color": "1 - 3"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-path": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/d3-path/-/d3-path-3.1.1.tgz",
      "integrity": "sha512-jsbgV8zIT38ReB9O7X7gcLndTQRONSqNNd+oGIaTBdUug4r5jFmp0N6RY9R5GWbdUDucn0qoTGyfjapT4tDhcg==",
      "license": "ISC",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-scale": {
      "version": "4.0.3",
      "resolved": "https://registry.npmjs.org/d3-scale/-/d3-scale-4.0.3.tgz",
      "integrity": "sha512-66cWobCNzcMvlfoaDHCxuIv9TBUWG1BLOWdv9kHHFuCr1JdqAWPvTmsaEYDD5NRMyWZ5+7u0GqiCDfMXMqh3hg==",
      "license": "ISC",
      "dependencies": {
        "d3-array": "2.10.0 - 3",
        "d3-format": "1 - 3",
        "d3-interpolate": "1.2.0 - 3",
        "d3-time": "2.1.1 - 3",
        "d3-time-format": "2 - 4"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-shape": {
      "version": "3.2.1",
      "resolved": "https://registry.npmjs.org/d3-shape/-/d3-shape-3.2.1.tgz",
      "integrity": "sha512-dm2o+lbKdzg9tY7GEag/dB9hcbodLfwkE/DkvqbELJXaMz0yKzWWhZqhbI7CKubukA7HnRyz0avdtvi7EPxPvw==",
      "license": "ISC",
      "dependencies": {
        "d3-path": "^3.1.1"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-time": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/d3-time/-/d3-time-3.1.1.tgz",
      "integrity": "sha512-Ze7rjrhMzdeulh0/hjcfFj7XLAHOfowtEMfsoG6DU866HPynQNW7Wfen6hzXcqKTv8XzxvF6Hzr5XD6bMHr2ug==",
      "license": "ISC",
      "dependencies": {
        "d3-array": "2 - 3"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-time-format": {
      "version": "4.1.1",
      "resolved": "https://registry.npmjs.org/d3-time-format/-/d3-time-format-4.1.1.tgz",
      "integrity": "sha512-22XaqjyCjpqgda20erhsOjGmC3vvYwTNYniKAd45W5UWLDF43moeOuV9qYpRqobIlsnK0UhnKZjUUJm3VgORUA==",
      "license": "ISC",
      "dependencies": {
        "d3-time": "1 - 3"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/d3-timer": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/d3-timer/-/d3-timer-3.0.2.tgz",
      "integrity": "sha512-1Il1aliroVSErrv5aulRBxAY+7+DnaoLIWGd1C6SsBTWDeobWiP/V69vwb8vT6abR1kKwaNe1196pmaQ1fK90A==",
      "license": "ISC",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/damerau-levenshtein": {
      "version": "1.0.8",
      "resolved": "https://registry.npmjs.org/damerau-levenshtein/-/damerau-levenshtein-1.0.8.tgz",
      "integrity": "sha512-sdQSFB7+llfUcQHUQO3+B8ERRj0Oa4w9POWMI/puGtuf7gFywGmkaLCElnudfTiKZV+NvHqL0ifzdrI8Ro7ESA==",
      "dev": true,
      "license": "BSD-2-Clause"
    },
    "node_modules/data-view-buffer": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/data-view-buffer/-/data-view-buffer-1.0.2.tgz",
      "integrity": "sha512-EmKO5V3OLXh1rtK2wgXRansaK1/mtVdTUEiEI0W8RkvgT05kfxaH29PliLnpLP73yYO6142Q72QNa8Wx/A5CqQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "es-errors": "^1.3.0",
        "is-data-view": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/data-view-byte-length": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/data-view-byte-length/-/data-view-byte-length-1.0.2.tgz",
      "integrity": "sha512-tuhGbE6CfTM9+5ANGf+oQb72Ky/0+s3xKUpHvShfiz2RxMFgFPjsXuRLBVMtvMs15awe45SRb83D6wH4ew6wlQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "es-errors": "^1.3.0",
        "is-data-view": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/inspect-js"
      }
    },
    "node_modules/data-view-byte-offset": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/data-view-byte-offset/-/data-view-byte-offset-1.0.1.tgz",
      "integrity": "sha512-BS8PfmtDGnrgYdOonGZQdLZslWIeCGFP9tpan0hi1Co2Zr2NKADsvGYA8XxuG/4UWgJ6Cjtv+YJnB6MM69QGlQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "is-data-view": "^1.0.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/debug": {
      "version": "4.4.3",
      "resolved": "https://registry.npmjs.org/debug/-/debug-4.4.3.tgz",
      "integrity": "sha512-RGwwWnwQvkVfavKVt22FGLw+xYSdzARwm0ru6DhTVA3umU5hZc28V3kO4stgYryrTlLpuvgI9GiijltAjNbcqA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.3"
      },
      "engines": {
        "node": ">=6.0"
      },
      "peerDependenciesMeta": {
        "supports-color": {
          "optional": true
        }
      }
    },
    "node_modules/decimal.js-light": {
      "version": "2.5.1",
      "resolved": "https://registry.npmjs.org/decimal.js-light/-/decimal.js-light-2.5.1.tgz",
      "integrity": "sha512-qIMFpTMZmny+MMIitAB6D7iVPEorVw6YQRWkvarTkT4tBeSLLiHzcwj6q0MmYSFCiVpiqPJTJEYIrpcPzVEIvg==",
      "license": "MIT"
    },
    "node_modules/deep-is": {
      "version": "0.1.4",
      "resolved": "https://registry.npmjs.org/deep-is/-/deep-is-0.1.4.tgz",
      "integrity": "sha512-oIPzksmTg4/MriiaYGO+okXDT7ztn/w3Eptv/+gSIdMdKsJo0u4CfYNFJPy+4SKMuCqGw2wxnA+URMg3t8a/bQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/define-data-property": {
      "version": "1.1.4",
      "resolved": "https://registry.npmjs.org/define-data-property/-/define-data-property-1.1.4.tgz",
      "integrity": "sha512-rBMvIzlpA8v6E+SJZoo++HAYqsLrkg7MSfIinMPFhmkorw7X+dOXVJQs+QT69zGkzMyfDnIMN2Wid1+NbL3T+A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-define-property": "^1.0.0",
        "es-errors": "^1.3.0",
        "gopd": "^1.0.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/define-properties": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/define-properties/-/define-properties-1.2.1.tgz",
      "integrity": "sha512-8QmQKqEASLd5nx0U1B1okLElbUuuttJ/AnYmRXbbbGDWh6uS208EjD4Xqq/I9wK7u0v6O08XhTWnt5XtEbR6Dg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-data-property": "^1.0.1",
        "has-property-descriptors": "^1.0.0",
        "object-keys": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/didyoumean": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/didyoumean/-/didyoumean-1.2.2.tgz",
      "integrity": "sha512-gxtyfqMg7GKyhQmb056K7M3xszy/myH8w+B4RT+QXBQsvAOdc3XymqDDPHx1BgPgsdAA5SIifona89YtRATDzw==",
      "dev": true,
      "license": "Apache-2.0"
    },
    "node_modules/dlv": {
      "version": "1.1.3",
      "resolved": "https://registry.npmjs.org/dlv/-/dlv-1.1.3.tgz",
      "integrity": "sha512-+HlytyjlPKnIG8XuRG8WvmBP8xs8P71y+SKKS6ZXWoEgLuePxtDoUEiH7WkdePWrQ5JBpE6aoVqfZfJUQkjXwA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/doctrine": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/doctrine/-/doctrine-3.0.0.tgz",
      "integrity": "sha512-yS+Q5i3hBf7GBkd4KG8a7eBNNWNGLTaEwwYWUijIYM7zrlYDM0BFXHjjPWlWZ1Rg7UaddZeIDmi9jF3HmqiQ2w==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "esutils": "^2.0.2"
      },
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/dom-helpers": {
      "version": "5.2.1",
      "resolved": "https://registry.npmjs.org/dom-helpers/-/dom-helpers-5.2.1.tgz",
      "integrity": "sha512-nRCa7CK3VTrM2NmGkIy4cbK7IZlgBE/PYMn55rrXefr5xXDP0LdtfPnblFDoVdcAfslJ7or6iqAUnx0CCGIWQA==",
      "license": "MIT",
      "dependencies": {
        "@babel/runtime": "^7.8.7",
        "csstype": "^3.0.2"
      }
    },
    "node_modules/dunder-proto": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/dunder-proto/-/dunder-proto-1.0.1.tgz",
      "integrity": "sha512-KIN/nDJBQRcXw0MLVhZE9iQHmG68qAVIBg9CqmUYjmQIhgij9U5MFvrqkUL5FbtyyzZuOeOt0zdeRe4UY7ct+A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.1",
        "es-errors": "^1.3.0",
        "gopd": "^1.2.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/eastasianwidth": {
      "version": "0.2.0",
      "resolved": "https://registry.npmjs.org/eastasianwidth/-/eastasianwidth-0.2.0.tgz",
      "integrity": "sha512-I88TYZWc9XiYHRQ4/3c5rjjfgkjhLyW2luGIheGERbNQ6OY7yTybanSpDXZa8y7VUP9YmDcYa+eyq4ca7iLqWA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/electron-to-chromium": {
      "version": "1.5.506",
      "resolved": "https://registry.npmjs.org/electron-to-chromium/-/electron-to-chromium-1.5.506.tgz",
      "integrity": "sha512-JhFskueBono6E/zOUXtRaCigBZ/jMcHXk5xhm3yIoQxTTSjmtff89uj8JbI7xUxRYuTJ5FhArUlfqF1MkD+wjw==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/emoji-regex": {
      "version": "9.2.2",
      "resolved": "https://registry.npmjs.org/emoji-regex/-/emoji-regex-9.2.2.tgz",
      "integrity": "sha512-L18DaJsXSUk2+42pv8mLs5jJT2hqFkFE4j21wOmgbUqsZ2hL72NsUU785g9RXgo3s0ZNgVl42TiHp3ZtOv/Vyg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/es-abstract": {
      "version": "1.24.2",
      "resolved": "https://registry.npmjs.org/es-abstract/-/es-abstract-1.24.2.tgz",
      "integrity": "sha512-2FpH9Q5i2RRwyEP1AylXe6nYLR5OhaJTZwmlcP0dL/+JCbgg7yyEo/sEK6HeGZRf3dFpWwThaRHVApXSkW3xeg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "array-buffer-byte-length": "^1.0.2",
        "arraybuffer.prototype.slice": "^1.0.4",
        "available-typed-arrays": "^1.0.7",
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.4",
        "data-view-buffer": "^1.0.2",
        "data-view-byte-length": "^1.0.2",
        "data-view-byte-offset": "^1.0.1",
        "es-define-property": "^1.0.1",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.1",
        "es-set-tostringtag": "^2.1.0",
        "es-to-primitive": "^1.3.0",
        "function.prototype.name": "^1.1.8",
        "get-intrinsic": "^1.3.0",
        "get-proto": "^1.0.1",
        "get-symbol-description": "^1.1.0",
        "globalthis": "^1.0.4",
        "gopd": "^1.2.0",
        "has-property-descriptors": "^1.0.2",
        "has-proto": "^1.2.0",
        "has-symbols": "^1.1.0",
        "hasown": "^2.0.2",
        "internal-slot": "^1.1.0",
        "is-array-buffer": "^3.0.5",
        "is-callable": "^1.2.7",
        "is-data-view": "^1.0.2",
        "is-negative-zero": "^2.0.3",
        "is-regex": "^1.2.1",
        "is-set": "^2.0.3",
        "is-shared-array-buffer": "^1.0.4",
        "is-string": "^1.1.1",
        "is-typed-array": "^1.1.15",
        "is-weakref": "^1.1.1",
        "math-intrinsics": "^1.1.0",
        "object-inspect": "^1.13.4",
        "object-keys": "^1.1.1",
        "object.assign": "^4.1.7",
        "own-keys": "^1.0.1",
        "regexp.prototype.flags": "^1.5.4",
        "safe-array-concat": "^1.1.3",
        "safe-push-apply": "^1.0.0",
        "safe-regex-test": "^1.1.0",
        "set-proto": "^1.0.0",
        "stop-iteration-iterator": "^1.1.0",
        "string.prototype.trim": "^1.2.10",
        "string.prototype.trimend": "^1.0.9",
        "string.prototype.trimstart": "^1.0.8",
        "typed-array-buffer": "^1.0.3",
        "typed-array-byte-length": "^1.0.3",
        "typed-array-byte-offset": "^1.0.4",
        "typed-array-length": "^1.0.7",
        "unbox-primitive": "^1.1.0",
        "which-typed-array": "^1.1.19"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/es-abstract-get": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/es-abstract-get/-/es-abstract-get-1.0.0.tgz",
      "integrity": "sha512-6PMWXpdhshVvFp+FoWYs1EvG1Nj0tvk0dZM+XcK0xMEM1czRVcP6ohqPWHy6qPagSpC8j4+p89WXlT+xXJs/fg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.2",
        "is-callable": "^1.2.7",
        "object-inspect": "^1.13.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/es-define-property": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/es-define-property/-/es-define-property-1.0.1.tgz",
      "integrity": "sha512-e3nRfgfUZ4rNGL232gUgX06QNyyez04KdjFrF+LTRoOXmrOgFKDg4BCdsjW8EnT69eqdYGmRpJwiPVYNrCaW3g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-errors": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/es-errors/-/es-errors-1.3.0.tgz",
      "integrity": "sha512-Zf5H2Kxt2xjTvbJvP2ZWLEICxA6j+hAmMzIlypy4xcBg1vKVnx89Wy0GbS+kf5cwCVFFzdCFh2XSCFNULS6csw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-iterator-helpers": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/es-iterator-helpers/-/es-iterator-helpers-1.4.0.tgz",
      "integrity": "sha512-c/A0P0oxkACDc+cKWw8evLXK83oBKgn0qPOqCYT4x9uolpCIJAcYvJC9QYKNDRPsTeGyCrQ326jrvgZWdCdK5Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.24.2",
        "es-errors": "^1.3.0",
        "es-set-tostringtag": "^2.1.0",
        "function-bind": "^1.1.2",
        "get-intrinsic": "^1.3.0",
        "globalthis": "^1.0.4",
        "gopd": "^1.2.0",
        "has-property-descriptors": "^1.0.2",
        "has-proto": "^1.2.0",
        "has-symbols": "^1.1.0",
        "internal-slot": "^1.1.0",
        "iterator.prototype": "^1.1.5",
        "math-intrinsics": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-object-atoms": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/es-object-atoms/-/es-object-atoms-1.1.2.tgz",
      "integrity": "sha512-HWcBoN6NileqtSydK2FqHbS/LoDd2pqrnQHLyJzBj4kOp/ky2MWMN694xOfkK8/SnUsW2DH7EfyVlydKCsm1Zw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-set-tostringtag": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/es-set-tostringtag/-/es-set-tostringtag-2.1.0.tgz",
      "integrity": "sha512-j6vWzfrGVfyXxge+O0x5sh6cvxAog0a/4Rdd2K36zCMV5eJ+/+tOAngRO8cODMNWbVRdVlmGZQL2YS3yR8bIUA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.6",
        "has-tostringtag": "^1.0.2",
        "hasown": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-shim-unscopables": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/es-shim-unscopables/-/es-shim-unscopables-1.1.0.tgz",
      "integrity": "sha512-d9T8ucsEhh8Bi1woXCf+TIKDIROLG5WCkxg8geBCbvk22kzwC5G2OnXVMO6FUsvQlgUUXQ2itephWDLqDzbeCw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hasown": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-to-primitive": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/es-to-primitive/-/es-to-primitive-1.3.4.tgz",
      "integrity": "sha512-yPDz7wqpg1/mmHLmS3tcfTfbw5f1eryXvyghYBffGdERwe+mV7ZcWzTR8LR17Kvqt3qfPurjlonmnq3MKXIOXw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-abstract-get": "^1.0.0",
        "es-define-property": "^1.0.1",
        "es-errors": "^1.3.0",
        "is-callable": "^1.2.7",
        "is-date-object": "^1.1.0",
        "is-symbol": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/escalade": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/escalade/-/escalade-3.2.0.tgz",
      "integrity": "sha512-WUj2qlxaQtO4g6Pq5c29GTcWGDyd8itL8zTlipgECz3JesAiiOKotd8JU6otB3PACgG6xkJUyVhboMS+bje/jA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/escape-string-regexp": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/escape-string-regexp/-/escape-string-regexp-4.0.0.tgz",
      "integrity": "sha512-TtpcNJ3XAzx3Gq8sWRzJaVajRs0uVxA2YAkdb1jm2YkPz4G6egUFAyA3n5vtEIZefPk5Wa4UXbKuS5fKkJWdgA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/eslint": {
      "version": "8.57.1",
      "resolved": "https://registry.npmjs.org/eslint/-/eslint-8.57.1.tgz",
      "integrity": "sha512-ypowyDxpVSYpkXr9WPv2PAZCtNip1Mv5KTW0SCurXv/9iOpcrH9PaqUElksqEB6pChqHGDRCFTyrZlGhnLNGiA==",
      "deprecated": "This version is no longer supported. Please see https://eslint.org/version-support for other options.",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@eslint-community/eslint-utils": "^4.2.0",
        "@eslint-community/regexpp": "^4.6.1",
        "@eslint/eslintrc": "^2.1.4",
        "@eslint/js": "8.57.1",
        "@humanwhocodes/config-array": "^0.13.0",
        "@humanwhocodes/module-importer": "^1.0.1",
        "@nodelib/fs.walk": "^1.2.8",
        "@ungap/structured-clone": "^1.2.0",
        "ajv": "^6.12.4",
        "chalk": "^4.0.0",
        "cross-spawn": "^7.0.2",
        "debug": "^4.3.2",
        "doctrine": "^3.0.0",
        "escape-string-regexp": "^4.0.0",
        "eslint-scope": "^7.2.2",
        "eslint-visitor-keys": "^3.4.3",
        "espree": "^9.6.1",
        "esquery": "^1.4.2",
        "esutils": "^2.0.2",
        "fast-deep-equal": "^3.1.3",
        "file-entry-cache": "^6.0.1",
        "find-up": "^5.0.0",
        "glob-parent": "^6.0.2",
        "globals": "^13.19.0",
        "graphemer": "^1.4.0",
        "ignore": "^5.2.0",
        "imurmurhash": "^0.1.4",
        "is-glob": "^4.0.0",
        "is-path-inside": "^3.0.3",
        "js-yaml": "^4.1.0",
        "json-stable-stringify-without-jsonify": "^1.0.1",
        "levn": "^0.4.1",
        "lodash.merge": "^4.6.2",
        "minimatch": "^3.1.2",
        "natural-compare": "^1.4.0",
        "optionator": "^0.9.3",
        "strip-ansi": "^6.0.1",
        "text-table": "^0.2.0"
      },
      "bin": {
        "eslint": "bin/eslint.js"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/eslint-config-next": {
      "version": "14.2.35",
      "resolved": "https://registry.npmjs.org/eslint-config-next/-/eslint-config-next-14.2.35.tgz",
      "integrity": "sha512-BpLsv01UisH193WyT/1lpHqq5iJ/Orfz9h/NOOlAmTUq4GY349PextQ62K4XpnaM9supeiEn3TaOTeQO07gURg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@next/eslint-plugin-next": "14.2.35",
        "@rushstack/eslint-patch": "^1.3.3",
        "@typescript-eslint/eslint-plugin": "^5.4.2 || ^6.0.0 || ^7.0.0 || ^8.0.0",
        "@typescript-eslint/parser": "^5.4.2 || ^6.0.0 || ^7.0.0 || ^8.0.0",
        "eslint-import-resolver-node": "^0.3.6",
        "eslint-import-resolver-typescript": "^3.5.2",
        "eslint-plugin-import": "^2.28.1",
        "eslint-plugin-jsx-a11y": "^6.7.1",
        "eslint-plugin-react": "^7.33.2",
        "eslint-plugin-react-hooks": "^4.5.0 || 5.0.0-canary-7118f5dd7-20230705"
      },
      "peerDependencies": {
        "eslint": "^7.23.0 || ^8.0.0",
        "typescript": ">=3.3.1"
      },
      "peerDependenciesMeta": {
        "typescript": {
          "optional": true
        }
      }
    },
    "node_modules/eslint-import-resolver-node": {
      "version": "0.3.10",
      "resolved": "https://registry.npmjs.org/eslint-import-resolver-node/-/eslint-import-resolver-node-0.3.10.tgz",
      "integrity": "sha512-tRrKqFyCaKict5hOd244sL6EQFNycnMQnBe+j8uqGNXYzsImGbGUU4ibtoaBmv5FLwJwcFJNeg1GeVjQfbMrDQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "debug": "^3.2.7",
        "is-core-module": "^2.16.1",
        "resolve": "^2.0.0-next.6"
      }
    },
    "node_modules/eslint-import-resolver-node/node_modules/debug": {
      "version": "3.2.7",
      "resolved": "https://registry.npmjs.org/debug/-/debug-3.2.7.tgz",
      "integrity": "sha512-CFjzYYAi4ThfiQvizrFQevTTXHtnCqWfe7x1AhgEscTz6ZbLbfoLRLPugTQyBth6f8ZERVUSyWHFD/7Wu4t1XQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.1"
      }
    },
    "node_modules/eslint-import-resolver-typescript": {
      "version": "3.10.1",
      "resolved": "https://registry.npmjs.org/eslint-import-resolver-typescript/-/eslint-import-resolver-typescript-3.10.1.tgz",
      "integrity": "sha512-A1rHYb06zjMGAxdLSkN2fXPBwuSaQ0iO5M/hdyS0Ajj1VBaRp0sPD3dn1FhME3c/JluGFbwSxyCfqdSbtQLAHQ==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "@nolyfill/is-core-module": "1.0.39",
        "debug": "^4.4.0",
        "get-tsconfig": "^4.10.0",
        "is-bun-module": "^2.0.0",
        "stable-hash": "^0.0.5",
        "tinyglobby": "^0.2.13",
        "unrs-resolver": "^1.6.2"
      },
      "engines": {
        "node": "^14.18.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint-import-resolver-typescript"
      },
      "peerDependencies": {
        "eslint": "*",
        "eslint-plugin-import": "*",
        "eslint-plugin-import-x": "*"
      },
      "peerDependenciesMeta": {
        "eslint-plugin-import": {
          "optional": true
        },
        "eslint-plugin-import-x": {
          "optional": true
        }
      }
    },
    "node_modules/eslint-module-utils": {
      "version": "2.14.0",
      "resolved": "https://registry.npmjs.org/eslint-module-utils/-/eslint-module-utils-2.14.0.tgz",
      "integrity": "sha512-W2WCRZ9Dqntd+2u8jJcVMV2PKulc6RdLgUUoh/yQr3uB6lo/ZOeGx11sv60/8S4QFFKNslAlWhr9u0Ef7ZW6Ig==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "debug": "^3.2.7"
      },
      "engines": {
        "node": ">=4"
      },
      "peerDependenciesMeta": {
        "eslint": {
          "optional": true
        }
      }
    },
    "node_modules/eslint-module-utils/node_modules/debug": {
      "version": "3.2.7",
      "resolved": "https://registry.npmjs.org/debug/-/debug-3.2.7.tgz",
      "integrity": "sha512-CFjzYYAi4ThfiQvizrFQevTTXHtnCqWfe7x1AhgEscTz6ZbLbfoLRLPugTQyBth6f8ZERVUSyWHFD/7Wu4t1XQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.1"
      }
    },
    "node_modules/eslint-plugin-import": {
      "version": "2.32.0",
      "resolved": "https://registry.npmjs.org/eslint-plugin-import/-/eslint-plugin-import-2.32.0.tgz",
      "integrity": "sha512-whOE1HFo/qJDyX4SnXzP4N6zOWn79WhnCUY/iDR0mPfQZO8wcYE4JClzI2oZrhBnnMUCBCHZhO6VQyoBU95mZA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@rtsao/scc": "^1.1.0",
        "array-includes": "^3.1.9",
        "array.prototype.findlastindex": "^1.2.6",
        "array.prototype.flat": "^1.3.3",
        "array.prototype.flatmap": "^1.3.3",
        "debug": "^3.2.7",
        "doctrine": "^2.1.0",
        "eslint-import-resolver-node": "^0.3.9",
        "eslint-module-utils": "^2.12.1",
        "hasown": "^2.0.2",
        "is-core-module": "^2.16.1",
        "is-glob": "^4.0.3",
        "minimatch": "^3.1.2",
        "object.fromentries": "^2.0.8",
        "object.groupby": "^1.0.3",
        "object.values": "^1.2.1",
        "semver": "^6.3.1",
        "string.prototype.trimend": "^1.0.9",
        "tsconfig-paths": "^3.15.0"
      },
      "engines": {
        "node": ">=4"
      },
      "peerDependencies": {
        "eslint": "^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9"
      }
    },
    "node_modules/eslint-plugin-import/node_modules/debug": {
      "version": "3.2.7",
      "resolved": "https://registry.npmjs.org/debug/-/debug-3.2.7.tgz",
      "integrity": "sha512-CFjzYYAi4ThfiQvizrFQevTTXHtnCqWfe7x1AhgEscTz6ZbLbfoLRLPugTQyBth6f8ZERVUSyWHFD/7Wu4t1XQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.1"
      }
    },
    "node_modules/eslint-plugin-import/node_modules/doctrine": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/doctrine/-/doctrine-2.1.0.tgz",
      "integrity": "sha512-35mSku4ZXK0vfCuHEDAwt55dg2jNajHZ1odvF+8SSr82EsZY4QmXfuWso8oEd8zRhVObSN18aM0CjSdoBX7zIw==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "esutils": "^2.0.2"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/eslint-plugin-import/node_modules/semver": {
      "version": "6.3.2",
      "resolved": "https://registry.npmjs.org/semver/-/semver-6.3.2.tgz",
      "integrity": "sha512-GYrCADwpu6yV5OAvchkQ27Z5wwMxWAEMg5NNWjyHh/5DboFFqbdbvYNIvZouQpxXyeMPoTOh0vdPYKlf0ZswdQ==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      }
    },
    "node_modules/eslint-plugin-jsx-a11y": {
      "version": "6.10.2",
      "resolved": "https://registry.npmjs.org/eslint-plugin-jsx-a11y/-/eslint-plugin-jsx-a11y-6.10.2.tgz",
      "integrity": "sha512-scB3nz4WmG75pV8+3eRUQOHZlNSUhFNq37xnpgRkCCELU3XMvXAxLk1eqWWyE22Ki4Q01Fnsw9BA3cJHDPgn2Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "aria-query": "^5.3.2",
        "array-includes": "^3.1.8",
        "array.prototype.flatmap": "^1.3.2",
        "ast-types-flow": "^0.0.8",
        "axe-core": "^4.10.0",
        "axobject-query": "^4.1.0",
        "damerau-levenshtein": "^1.0.8",
        "emoji-regex": "^9.2.2",
        "hasown": "^2.0.2",
        "jsx-ast-utils": "^3.3.5",
        "language-tags": "^1.0.9",
        "minimatch": "^3.1.2",
        "object.fromentries": "^2.0.8",
        "safe-regex-test": "^1.0.3",
        "string.prototype.includes": "^2.0.1"
      },
      "engines": {
        "node": ">=4.0"
      },
      "peerDependencies": {
        "eslint": "^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9"
      }
    },
    "node_modules/eslint-plugin-react": {
      "version": "7.37.5",
      "resolved": "https://registry.npmjs.org/eslint-plugin-react/-/eslint-plugin-react-7.37.5.tgz",
      "integrity": "sha512-Qteup0SqU15kdocexFNAJMvCJEfa2xUKNV4CC1xsVMrIIqEy3SQ/rqyxCWNzfrd3/ldy6HMlD2e0JDVpDg2qIA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "array-includes": "^3.1.8",
        "array.prototype.findlast": "^1.2.5",
        "array.prototype.flatmap": "^1.3.3",
        "array.prototype.tosorted": "^1.1.4",
        "doctrine": "^2.1.0",
        "es-iterator-helpers": "^1.2.1",
        "estraverse": "^5.3.0",
        "hasown": "^2.0.2",
        "jsx-ast-utils": "^2.4.1 || ^3.0.0",
        "minimatch": "^3.1.2",
        "object.entries": "^1.1.9",
        "object.fromentries": "^2.0.8",
        "object.values": "^1.2.1",
        "prop-types": "^15.8.1",
        "resolve": "^2.0.0-next.5",
        "semver": "^6.3.1",
        "string.prototype.matchall": "^4.0.12",
        "string.prototype.repeat": "^1.0.0"
      },
      "engines": {
        "node": ">=4"
      },
      "peerDependencies": {
        "eslint": "^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9.7"
      }
    },
    "node_modules/eslint-plugin-react-hooks": {
      "version": "5.0.0-canary-7118f5dd7-20230705",
      "resolved": "https://registry.npmjs.org/eslint-plugin-react-hooks/-/eslint-plugin-react-hooks-5.0.0-canary-7118f5dd7-20230705.tgz",
      "integrity": "sha512-AZYbMo/NW9chdL7vk6HQzQhT+PvTAEVqWk9ziruUoW2kAOcN5qNyelv70e0F1VNQAbvutOC9oc+xfWycI9FxDw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "peerDependencies": {
        "eslint": "^3.0.0 || ^4.0.0 || ^5.0.0 || ^6.0.0 || ^7.0.0 || ^8.0.0-0"
      }
    },
    "node_modules/eslint-plugin-react/node_modules/doctrine": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/doctrine/-/doctrine-2.1.0.tgz",
      "integrity": "sha512-35mSku4ZXK0vfCuHEDAwt55dg2jNajHZ1odvF+8SSr82EsZY4QmXfuWso8oEd8zRhVObSN18aM0CjSdoBX7zIw==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "esutils": "^2.0.2"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/eslint-plugin-react/node_modules/semver": {
      "version": "6.3.2",
      "resolved": "https://registry.npmjs.org/semver/-/semver-6.3.2.tgz",
      "integrity": "sha512-GYrCADwpu6yV5OAvchkQ27Z5wwMxWAEMg5NNWjyHh/5DboFFqbdbvYNIvZouQpxXyeMPoTOh0vdPYKlf0ZswdQ==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      }
    },
    "node_modules/eslint-scope": {
      "version": "7.2.2",
      "resolved": "https://registry.npmjs.org/eslint-scope/-/eslint-scope-7.2.2.tgz",
      "integrity": "sha512-dOt21O7lTMhDM+X9mB4GX+DZrZtCUJPL/wlcTqxyrx5IvO0IYtILdtrQGQp+8n5S0gwSVmOf9NQrjMOgfQZlIg==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "esrecurse": "^4.3.0",
        "estraverse": "^5.2.0"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/eslint-visitor-keys": {
      "version": "3.4.3",
      "resolved": "https://registry.npmjs.org/eslint-visitor-keys/-/eslint-visitor-keys-3.4.3.tgz",
      "integrity": "sha512-wpc+LXeiyiisxPlEkUzU6svyS1frIO3Mgxj1fdy7Pm8Ygzguax2N3Fa/D/ag1WqbOprdI+uY6wMUl8/a2G+iag==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/espree": {
      "version": "9.6.1",
      "resolved": "https://registry.npmjs.org/espree/-/espree-9.6.1.tgz",
      "integrity": "sha512-oruZaFkjorTpF32kDSI5/75ViwGeZginGGy2NoOSg3Q9bnwlnmDm4HLnkl0RE3n+njDXR037aY1+x58Z/zFdwQ==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "acorn": "^8.9.0",
        "acorn-jsx": "^5.3.2",
        "eslint-visitor-keys": "^3.4.1"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/esquery": {
      "version": "1.7.0",
      "resolved": "https://registry.npmjs.org/esquery/-/esquery-1.7.0.tgz",
      "integrity": "sha512-Ap6G0WQwcU/LHsvLwON1fAQX9Zp0A2Y6Y/cJBl9r/JbW90Zyg4/zbG6zzKa2OTALELarYHmKu0GhpM5EO+7T0g==",
      "dev": true,
      "license": "BSD-3-Clause",
      "dependencies": {
        "estraverse": "^5.1.0"
      },
      "engines": {
        "node": ">=0.10"
      }
    },
    "node_modules/esrecurse": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/esrecurse/-/esrecurse-4.3.0.tgz",
      "integrity": "sha512-KmfKL3b6G+RXvP8N1vr3Tq1kL/oCFgn2NYXEtqP8/L3pKapUA4G8cFVaoF3SU323CD4XypR/ffioHmkti6/Tag==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "estraverse": "^5.2.0"
      },
      "engines": {
        "node": ">=4.0"
      }
    },
    "node_modules/estraverse": {
      "version": "5.3.0",
      "resolved": "https://registry.npmjs.org/estraverse/-/estraverse-5.3.0.tgz",
      "integrity": "sha512-MMdARuVEQziNTeJD8DgMqmhwR11BRQ/cBP+pLtYdSTnf3MIO8fFeiINEbX36ZdNlfU/7A9f3gUw49B3oQsvwBA==",
      "dev": true,
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=4.0"
      }
    },
    "node_modules/esutils": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/esutils/-/esutils-2.0.3.tgz",
      "integrity": "sha512-kVscqXk4OCp68SZ0dkgEKVi6/8ij300KBWTJq32P/dYeWTSwK41WyTxalN1eRmA5Z9UU/LX9D7FWSmV9SAYx6g==",
      "dev": true,
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/eventemitter3": {
      "version": "4.0.7",
      "resolved": "https://registry.npmjs.org/eventemitter3/-/eventemitter3-4.0.7.tgz",
      "integrity": "sha512-8guHBZCwKnFhYdHr2ysuRWErTwhoN2X8XELRlrRwpmfeY2jjuUN4taQMsULKUVo1K4DvZl+0pgfyoysHxvmvEw==",
      "license": "MIT"
    },
    "node_modules/fast-deep-equal": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/fast-deep-equal/-/fast-deep-equal-3.1.3.tgz",
      "integrity": "sha512-f3qQ9oQy9j2AhBe/H9VC91wLmKBCCU/gDOnKNAYG5hswO7BLKj09Hc5HYNz9cGI++xlpDCIgDaitVs03ATR84Q==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fast-equals": {
      "version": "5.4.8",
      "resolved": "https://registry.npmjs.org/fast-equals/-/fast-equals-5.4.8.tgz",
      "integrity": "sha512-aQ2OHUgvlAydFy2mKLcUMWZNcFo4zUTBv2s+76hzCGfcYH0s+ZKEDUWTe21eEYBLlxbJBm8QOP77LV0YqZdNsg==",
      "license": "MIT",
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/fast-glob": {
      "version": "3.3.3",
      "resolved": "https://registry.npmjs.org/fast-glob/-/fast-glob-3.3.3.tgz",
      "integrity": "sha512-7MptL8U0cqcFdzIzwOTHoilX9x5BrNqye7Z/LuC7kCMRio1EMSyqRK3BEAUD7sXRq4iT4AzTVuZdhgQ2TCvYLg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@nodelib/fs.stat": "^2.0.2",
        "@nodelib/fs.walk": "^1.2.3",
        "glob-parent": "^5.1.2",
        "merge2": "^1.3.0",
        "micromatch": "^4.0.8"
      },
      "engines": {
        "node": ">=8.6.0"
      }
    },
    "node_modules/fast-glob/node_modules/glob-parent": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-5.1.2.tgz",
      "integrity": "sha512-AOIgSQCepiJYwP3ARnGx+5VnTu2HBYdzbGP45eLw1vr3zB3vZLeyed1sC9hnbcOc9/SrMyM5RPQrkGz4aS9Zow==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "is-glob": "^4.0.1"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/fast-json-stable-stringify": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/fast-json-stable-stringify/-/fast-json-stable-stringify-2.1.0.tgz",
      "integrity": "sha512-lhd/wF+Lk98HZoTCtlVraHtfh5XYijIjalXck7saUtuanSDyLMxnHhSXEDJqHxD7msR8D0uCmqlkwjCV8xvwHw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fast-levenshtein": {
      "version": "2.0.6",
      "resolved": "https://registry.npmjs.org/fast-levenshtein/-/fast-levenshtein-2.0.6.tgz",
      "integrity": "sha512-DCXu6Ifhqcks7TZKY3Hxp3y6qphY5SJZmrWMDrKcERSOXWQdMhU9Ig/PYrzyw/ul9jOIyh0N4M0tbC5hodg8dw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fastq": {
      "version": "1.20.3",
      "resolved": "https://registry.npmjs.org/fastq/-/fastq-1.20.3.tgz",
      "integrity": "sha512-XKv5nnLs6nLF71NgiKJLIZFLkPyIEuOselLG7ujZnGrRfQK8HpvY+WqKhAJUAdLomwVHErVS4LfxFlPq0/FTAw==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "reusify": "^1.0.4"
      }
    },
    "node_modules/file-entry-cache": {
      "version": "6.0.1",
      "resolved": "https://registry.npmjs.org/file-entry-cache/-/file-entry-cache-6.0.1.tgz",
      "integrity": "sha512-7Gps/XWymbLk2QLYK4NzpMOrYjMhdIxXuIvy2QBsLE6ljuodKvdkWs/cpyJJ3CVIVpH0Oi1Hvg1ovbMzLdFBBg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "flat-cache": "^3.0.4"
      },
      "engines": {
        "node": "^10.12.0 || >=12.0.0"
      }
    },
    "node_modules/fill-range": {
      "version": "7.1.1",
      "resolved": "https://registry.npmjs.org/fill-range/-/fill-range-7.1.1.tgz",
      "integrity": "sha512-YsGpe3WHLK8ZYi4tWDg2Jy3ebRz2rXowDxnld4bkQB00cc/1Zw9AWnC0i9ztDJitivtQvaI9KaLyKrc+hBW0yg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "to-regex-range": "^5.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/find-up": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/find-up/-/find-up-5.0.0.tgz",
      "integrity": "sha512-78/PXT1wlLLDgTzDs7sjq9hzz0vXD+zn+7wypEe4fXQxCmdmqfGsEPQxmiCSQI3ajFV91bVSsvNtrJRiW6nGng==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "locate-path": "^6.0.0",
        "path-exists": "^4.0.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/flat-cache": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/flat-cache/-/flat-cache-3.2.0.tgz",
      "integrity": "sha512-CYcENa+FtcUKLmhhqyctpclsq7QF38pKjZHsGNiSQF5r4FtoKDWabFDl3hzaEQMvT1LHEysw5twgLvpYYb4vbw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "flatted": "^3.2.9",
        "keyv": "^4.5.3",
        "rimraf": "^3.0.2"
      },
      "engines": {
        "node": "^10.12.0 || >=12.0.0"
      }
    },
    "node_modules/flatted": {
      "version": "3.6.1",
      "resolved": "https://registry.npmjs.org/flatted/-/flatted-3.6.1.tgz",
      "integrity": "sha512-y+dSAAo8rcx1/R6Z3XbZkNN2bou7nx+EhemVqSpklBZdLCxJbtCG4WnuGXrDanpFht8umbN0+4BLlf8wtDoLhg==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/for-each": {
      "version": "0.3.5",
      "resolved": "https://registry.npmjs.org/for-each/-/for-each-0.3.5.tgz",
      "integrity": "sha512-dKx12eRCVIzqCxFGplyFKJMPvLEWgmNtUrpTiJIR5u97zEhRG8ySrtboPHZXx7daLxQVrl643cTzbab2tkQjxg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-callable": "^1.2.7"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/foreground-child": {
      "version": "3.3.1",
      "resolved": "https://registry.npmjs.org/foreground-child/-/foreground-child-3.3.1.tgz",
      "integrity": "sha512-gIXjKqtFuWEgzFRJA9WCQeSJLZDjgJUOMCMzxtvFq/37KojM1BFGufqsCy0r4qSQmYLsZYMeyRqzIWOMup03sw==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "cross-spawn": "^7.0.6",
        "signal-exit": "^4.0.1"
      },
      "engines": {
        "node": ">=14"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/fraction.js": {
      "version": "5.3.4",
      "resolved": "https://registry.npmjs.org/fraction.js/-/fraction.js-5.3.4.tgz",
      "integrity": "sha512-1X1NTtiJphryn/uLQz3whtY6jK3fTqoE3ohKs0tT+Ujr1W59oopxmoEh7Lu5p6vBaPbgoM0bzveAW4Qi5RyWDQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "*"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/rawify"
      }
    },
    "node_modules/framer-motion": {
      "version": "11.18.2",
      "resolved": "https://registry.npmjs.org/framer-motion/-/framer-motion-11.18.2.tgz",
      "integrity": "sha512-5F5Och7wrvtLVElIpclDT0CBzMVg3dL22B64aZwHtsIY8RB4mXICLrkajK4G9R+ieSAGcgrLeae2SeUTg2pr6w==",
      "license": "MIT",
      "dependencies": {
        "motion-dom": "^11.18.1",
        "motion-utils": "^11.18.1",
        "tslib": "^2.4.0"
      },
      "peerDependencies": {
        "@emotion/is-prop-valid": "*",
        "react": "^18.0.0 || ^19.0.0",
        "react-dom": "^18.0.0 || ^19.0.0"
      },
      "peerDependenciesMeta": {
        "@emotion/is-prop-valid": {
          "optional": true
        },
        "react": {
          "optional": true
        },
        "react-dom": {
          "optional": true
        }
      }
    },
    "node_modules/fs.realpath": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/fs.realpath/-/fs.realpath-1.0.0.tgz",
      "integrity": "sha512-OO0pH2lK6a0hZnAdau5ItzHPI6pUlvI7jMVnxUQRtw4owF2wk8lOSabtGDCTP4Ggrg2MbGnWO9X8K1t4+fGMDw==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/fsevents": {
      "version": "2.3.3",
      "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz",
      "integrity": "sha512-5xoDfX+fL7faATnagmWPpbFtwh/R77WmMMqqHGS65C3vvB0YHrgF+B1YmZ3441tMj5n63k0212XNoJwzlhffQw==",
      "dev": true,
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
      }
    },
    "node_modules/function-bind": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/function-bind/-/function-bind-1.1.2.tgz",
      "integrity": "sha512-7XHNxH7qX9xG5mIwxkhumTox/MIRNcOgDrxWsMt2pAr23WHp6MrRlN7FBSFpCpr+oVO0F744iUgR82nJMfG2SA==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/function.prototype.name": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/function.prototype.name/-/function.prototype.name-1.2.0.tgz",
      "integrity": "sha512-jObKIik1P2QjPHP5nz5BaOtUlfgS0fWo8IUByNXkM+o+02sJOi94em77GwJKQSJ3gfPHdgzLNrHc1uokV4P/ew==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "es-define-property": "^1.0.1",
        "es-errors": "^1.3.0",
        "functions-have-names": "^1.2.3",
        "has-property-descriptors": "^1.0.2",
        "hasown": "^2.0.4",
        "is-callable": "^1.2.7",
        "is-document.all": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/functions-have-names": {
      "version": "1.2.3",
      "resolved": "https://registry.npmjs.org/functions-have-names/-/functions-have-names-1.2.3.tgz",
      "integrity": "sha512-xckBUXyTIqT97tq2x2AMb+g163b5JFysYk0x4qxNFwbfQkmNZoiRHb6sPzI9/QV33WeuvVYBUIiD4NzNIyqaRQ==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/generator-function": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/generator-function/-/generator-function-2.0.1.tgz",
      "integrity": "sha512-SFdFmIJi+ybC0vjlHN0ZGVGHc3lgE0DxPAT0djjVg+kjOnSqclqmj0KQ7ykTOLP6YxoqOvuAODGdcHJn+43q3g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/get-intrinsic": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/get-intrinsic/-/get-intrinsic-1.3.0.tgz",
      "integrity": "sha512-9fSjSaos/fRIVIp+xSJlE6lfwhES7LNtKaCBIamHsjr2na1BiABJPo0mOjjz8GJDURarmCPGqaiVg5mfjb98CQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.2",
        "es-define-property": "^1.0.1",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.1",
        "function-bind": "^1.1.2",
        "get-proto": "^1.0.1",
        "gopd": "^1.2.0",
        "has-symbols": "^1.1.0",
        "hasown": "^2.0.2",
        "math-intrinsics": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/get-proto": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/get-proto/-/get-proto-1.0.1.tgz",
      "integrity": "sha512-sTSfBjoXBp89JvIKIefqw7U2CCebsc74kiY6awiGogKtoSGbgjYE/G/+l9sF3MWFPNc9IcoOC4ODfKHfxFmp0g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "dunder-proto": "^1.0.1",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/get-symbol-description": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/get-symbol-description/-/get-symbol-description-1.1.0.tgz",
      "integrity": "sha512-w9UMqWwJxHNOvoNzSJ2oPF5wvYcvP7jUvYzhp67yEhTi17ZDBBC1z9pTdGuzjD+EFIqLSYRweZjqfiPzQ06Ebg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.6"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/get-tsconfig": {
      "version": "4.14.7",
      "resolved": "https://registry.npmjs.org/get-tsconfig/-/get-tsconfig-4.14.7.tgz",
      "integrity": "sha512-uT5DTS9DxGH3MRSl+tqgUAeHHOG9eiJQQS6U3fWoP3W2o3qeo8EZTGXVy97+/0RGZTykasxCr2coaVs/vGsujA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "resolve-pkg-maps": "^1.0.0"
      },
      "funding": {
        "url": "https://github.com/privatenumber/get-tsconfig?sponsor=1"
      }
    },
    "node_modules/glob": {
      "version": "10.3.10",
      "resolved": "https://registry.npmjs.org/glob/-/glob-10.3.10.tgz",
      "integrity": "sha512-fa46+tv1Ak0UPK1TOy/pZrIybNNt4HCv7SDzwyfiOZkvZLEbjsZkJBPtDHVshZjbecAoAGSC20MjLDG/qr679g==",
      "deprecated": "Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "foreground-child": "^3.1.0",
        "jackspeak": "^2.3.5",
        "minimatch": "^9.0.1",
        "minipass": "^5.0.0 || ^6.0.2 || ^7.0.0",
        "path-scurry": "^1.10.1"
      },
      "bin": {
        "glob": "dist/esm/bin.mjs"
      },
      "engines": {
        "node": ">=16 || 14 >=14.17"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/glob-parent": {
      "version": "6.0.2",
      "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-6.0.2.tgz",
      "integrity": "sha512-XxwI8EOhVQgWp6iDL+3b0r86f4d6AX6zSU55HfB4ydCEuXLXc5FcYeOu+nnGftS4TEju/11rt4KJPTMgbfmv4A==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "is-glob": "^4.0.3"
      },
      "engines": {
        "node": ">=10.13.0"
      }
    },
    "node_modules/glob/node_modules/brace-expansion": {
      "version": "2.1.8",
      "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-2.1.8.tgz",
      "integrity": "sha512-BnlDzDYQoplTsZSvPi86CNzmbcb07X8ufR8fk1zivaiEJlXJkiq1MQyDCVmlWcsWbj6aWXqHnrwwevbrm/Saig==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "balanced-match": "^1.0.0"
      }
    },
    "node_modules/glob/node_modules/minimatch": {
      "version": "9.0.9",
      "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-9.0.9.tgz",
      "integrity": "sha512-OBwBN9AL4dqmETlpS2zasx+vTeWclWzkblfZk7KTA5j3jeOONz/tRCnZomUyvNg83wL5Zv9Ss6HMJXAgL8R2Yg==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "brace-expansion": "^2.0.2"
      },
      "engines": {
        "node": ">=16 || 14 >=14.17"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/globals": {
      "version": "13.24.0",
      "resolved": "https://registry.npmjs.org/globals/-/globals-13.24.0.tgz",
      "integrity": "sha512-AhO5QUcj8llrbG09iWhPU2B204J1xnPeL8kQmVorSsy+Sjj1sk8gIyh6cUocGmH4L0UuhAJy+hJMRA4mgA4mFQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "type-fest": "^0.20.2"
      },
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/globalthis": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/globalthis/-/globalthis-1.0.4.tgz",
      "integrity": "sha512-DpLKbNU4WylpxJykQujfCcwYWiV/Jhm50Goo0wrVILAv5jOr9d+H+UR3PhSCD2rCCEIg0uc+G+muBTwD54JhDQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-properties": "^1.2.1",
        "gopd": "^1.0.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/gopd": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/gopd/-/gopd-1.2.0.tgz",
      "integrity": "sha512-ZUKRh6/kUFoAiTAtTYPZJ3hw9wNxx+BIBOijnlG9PnrJsCcSjs1wyyD6vJpaYtgnzDrKYRSqf3OO6Rfa93xsRg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/graceful-fs": {
      "version": "4.2.12",
      "resolved": "https://registry.npmjs.org/graceful-fs/-/graceful-fs-4.2.12.tgz",
      "integrity": "sha512-iuyGF2E4oafQfPsRrG2wtY2ILupMhvtdrhzrxB+0VcjsPpSPttpfYdjnGFGsTi5MaJFjI1jOKHPQ6UTbTj9TAw==",
      "license": "BlueOak-1.0.0"
    },
    "node_modules/graphemer": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/graphemer/-/graphemer-1.4.0.tgz",
      "integrity": "sha512-EtKwoO6kxCL9WO5xipiHTZlSzBm7WLT627TqC/uVRd0HKmq8NXyebnNYxDoBi7wt8eTWrUrKXCOVaFq9x1kgag==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/has-bigints": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/has-bigints/-/has-bigints-1.1.0.tgz",
      "integrity": "sha512-R3pbpkcIqv2Pm3dUwgjclDRVmWpTJW2DcMzcIhEXEx1oh/CEMObMm3KLmRJOdvhM7o4uQBnwr8pzRK2sJWIqfg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-flag": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/has-flag/-/has-flag-4.0.0.tgz",
      "integrity": "sha512-EykJT/Q1KjTWctppgIAgfSO0tKVuZUjhgMr17kqTumMl6Afv3EISleU7qZUzoXDFTAHTDC4NOoG/ZxU3EvlMPQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/has-property-descriptors": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/has-property-descriptors/-/has-property-descriptors-1.0.2.tgz",
      "integrity": "sha512-55JNKuIW+vq4Ke1BjOTjM2YctQIvCT7GFzHwmfZPGo5wnrgkid0YQtnAleFSqumZm4az3n2BS+erby5ipJdgrg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-define-property": "^1.0.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-proto": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/has-proto/-/has-proto-1.2.0.tgz",
      "integrity": "sha512-KIL7eQPfHQRC8+XluaIw7BHUwwqL19bQn4hzNgdr+1wXoU0KKj6rufu47lhY7KbJR2C6T6+PfyN0Ea7wkSS+qQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "dunder-proto": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-symbols": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/has-symbols/-/has-symbols-1.1.0.tgz",
      "integrity": "sha512-1cDNdwJ2Jaohmb3sg4OmKaMBwuC48sYni5HUw2DvsC8LjGTLK9h+eb1X6RyuOHe4hT0ULCW68iomhjUoKUqlPQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-tostringtag": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/has-tostringtag/-/has-tostringtag-1.0.2.tgz",
      "integrity": "sha512-NqADB8VjPFLM2V0VvHUewwwsw0ZWBaIdgo+ieHtK3hasLz4qeCRjYcqfB6AQrBggRKppKF8L52/VqdVsO47Dlw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "has-symbols": "^1.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/hasown": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/hasown/-/hasown-2.0.4.tgz",
      "integrity": "sha512-T2UbfbBEF32wiepXIsMlTW9+dDYC6wMh/t/vYA4tuOMKqWz/n3vr1NFSxQiyP+zk2mXsoMA/i/7qV6LKut1t1A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "function-bind": "^1.1.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/ignore": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/ignore/-/ignore-5.3.2.tgz",
      "integrity": "sha512-hsBTNUqQTDwkWtcdYI2i06Y/nUBEsNEDJKjWdigLvegy8kDuJAS8uRlpkkcQpyEXL0Z/pjDy5HBmMjRCJ2gq+g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 4"
      }
    },
    "node_modules/import-fresh": {
      "version": "3.3.1",
      "resolved": "https://registry.npmjs.org/import-fresh/-/import-fresh-3.3.1.tgz",
      "integrity": "sha512-TR3KfrTZTYLPB6jUjfx6MF9WcWrHL9su5TObK4ZkYgBdWKPOFoSoQIdEuTuR82pmtxH2spWG9h6etwfr1pLBqQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "parent-module": "^1.0.0",
        "resolve-from": "^4.0.0"
      },
      "engines": {
        "node": ">=6"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/imurmurhash": {
      "version": "0.1.4",
      "resolved": "https://registry.npmjs.org/imurmurhash/-/imurmurhash-0.1.4.tgz",
      "integrity": "sha512-JmXMZ6wuvDmLiHEml9ykzqO6lwFbof0GG4IkcGaENdCRDDmMVnny7s5HsIgHCbaq0w2MyPhDqkhTUgS2LU2PHA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.8.19"
      }
    },
    "node_modules/inflight": {
      "version": "1.0.6",
      "resolved": "https://registry.npmjs.org/inflight/-/inflight-1.0.6.tgz",
      "integrity": "sha512-k92I/b08q4wvFscXCLvqfsHCrjrF7yiXsQuIVvVE7N82W3+aqpzuUdBbfhWcy/FZR3/4IgflMgKLOsvPDrGCJA==",
      "deprecated": "This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "once": "^1.3.0",
        "wrappy": "1"
      }
    },
    "node_modules/inherits": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/inherits/-/inherits-2.0.4.tgz",
      "integrity": "sha512-k/vGaX4/Yla3WzyMCvTQOXYeIHvqOKtnqBduzTHpzpQZzAskKMhZ2K+EnBiSM9zGSoIFeMpXKxa4dYeZIQqewQ==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/internal-slot": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/internal-slot/-/internal-slot-1.1.0.tgz",
      "integrity": "sha512-4gd7VpWNQNB4UKKCFFVcp1AVv+FMOgs9NKzjHKusc8jTMhd5eL1NqQqOpE0KzMds804/yHlglp3uxgluOqAPLw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "hasown": "^2.0.2",
        "side-channel": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/internmap": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/internmap/-/internmap-2.0.3.tgz",
      "integrity": "sha512-5Hh7Y1wQbvY5ooGgPbDaL5iYLAPzMTUrjMulskHLH6wnv/A+1q5rgEaiuqEjB+oxGXIVZs1FF+R/KPN3ZSQYYg==",
      "license": "ISC",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/is-array-buffer": {
      "version": "3.0.5",
      "resolved": "https://registry.npmjs.org/is-array-buffer/-/is-array-buffer-3.0.5.tgz",
      "integrity": "sha512-DDfANUiiG2wC1qawP66qlTugJeL5HyzMpfr8lLK+jMQirGzNod0B12cFB/9q838Ru27sBwfw78/rdoU7RERz6A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.3",
        "get-intrinsic": "^1.2.6"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-async-function": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/is-async-function/-/is-async-function-2.1.1.tgz",
      "integrity": "sha512-9dgM/cZBnNvjzaMYHVoxxfPj2QXt22Ev7SuuPrs+xav0ukGB0S6d4ydZdEiM48kLx5kDV+QBPrpVnFyefL8kkQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "async-function": "^1.0.0",
        "call-bound": "^1.0.3",
        "get-proto": "^1.0.1",
        "has-tostringtag": "^1.0.2",
        "safe-regex-test": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-bigint": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/is-bigint/-/is-bigint-1.1.0.tgz",
      "integrity": "sha512-n4ZT37wG78iz03xPRKJrHTdZbe3IicyucEtdRsV5yglwc3GyUfbAfpSeD0FJ41NbUNSt5wbhqfp1fS+BgnvDFQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "has-bigints": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-binary-path": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/is-binary-path/-/is-binary-path-2.1.0.tgz",
      "integrity": "sha512-ZMERYes6pDydyuGidse7OsHxtbI7WVeUEozgR/g7rd0xUimYNlvZRE/K2MgZTjWy725IfelLeVcEM97mmtRGXw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "binary-extensions": "^2.0.0"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/is-boolean-object": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/is-boolean-object/-/is-boolean-object-1.2.2.tgz",
      "integrity": "sha512-wa56o2/ElJMYqjCjGkXri7it5FbebW5usLw/nPmCMs5DeZ7eziSYZhSmPRn0txqeW4LnAmQQU7FgqLpsEFKM4A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "has-tostringtag": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-bun-module": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/is-bun-module/-/is-bun-module-2.0.0.tgz",
      "integrity": "sha512-gNCGbnnnnFAUGKeZ9PdbyeGYJqewpmc2aKHUEMO5nQPWU9lOmv7jcmQIv+qHD8fXW6W7qfuCwX4rY9LNRjXrkQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "semver": "^7.7.1"
      }
    },
    "node_modules/is-callable": {
      "version": "1.2.7",
      "resolved": "https://registry.npmjs.org/is-callable/-/is-callable-1.2.7.tgz",
      "integrity": "sha512-1BC0BVFhS/p0qtw6enp8e+8OD0UrK0oFLztSjNzhcKA3WDuJxxAPXzPuPtKkjEY9UUoEWlX/8fgKeu2S8i9JTA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-core-module": {
      "version": "2.18.0",
      "resolved": "https://registry.npmjs.org/is-core-module/-/is-core-module-2.18.0.tgz",
      "integrity": "sha512-qyax9fgaKOEC4qK8WZn7Q4IcoZC9RC1O1fFxRcRTq/oMMkWT/uXpqpXa12kzWR409zAt1drYN9N9BO26UmBCmw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hasown": "^2.0.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-data-view": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/is-data-view/-/is-data-view-1.0.2.tgz",
      "integrity": "sha512-RKtWF8pGmS87i2D6gqQu/l7EYRlVdfzemCJN/P3UOs//x1QE7mfhvzHIApBTRf7axvT6DMGwSwBXYCT0nfB9xw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "get-intrinsic": "^1.2.6",
        "is-typed-array": "^1.1.13"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-date-object": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/is-date-object/-/is-date-object-1.1.0.tgz",
      "integrity": "sha512-PwwhEakHVKTdRNVOw+/Gyh0+MzlCl4R6qKvkhuvLtPMggI1WAHt9sOwZxQLSGpUaDnrdyDsomoRgNnCfKNSXXg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "has-tostringtag": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-document.all": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/is-document.all/-/is-document.all-1.0.0.tgz",
      "integrity": "sha512-+XSoyS05OdBbhFuELhgTCpFNHkpBOJqtsZfUFFpe5QTw+9Sjbh8zitxhQkYAo6wV7e1Vb8cAPvpCk9jGam/82g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-extglob": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/is-extglob/-/is-extglob-2.1.1.tgz",
      "integrity": "sha512-SbKbANkN603Vi4jEZv49LeVJMn4yGwsbzZworEoyEiutsN3nJYdbO36zfhGJ6QEDpOZIFkDtnq5JRxmvl3jsoQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-finalizationregistry": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/is-finalizationregistry/-/is-finalizationregistry-1.1.1.tgz",
      "integrity": "sha512-1pC6N8qWJbWoPtEjgcL2xyhQOP491EQjeUo3qTKcmV8YSDDJrOepfG8pcC7h/QgnQHYSv0mJ3Z/ZWxmatVrysg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-fullwidth-code-point": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/is-fullwidth-code-point/-/is-fullwidth-code-point-3.0.0.tgz",
      "integrity": "sha512-zymm5+u+sCsSWyD9qNaejV3DFvhCKclKdizYaJUuHA83RLjb7nSuGnddCHGv0hk+KY7BMAlsWeK4Ueg6EV6XQg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/is-generator-function": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/is-generator-function/-/is-generator-function-1.1.2.tgz",
      "integrity": "sha512-upqt1SkGkODW9tsGNG5mtXTXtECizwtS2kA161M+gJPc1xdb/Ax629af6YrTwcOeQHbewrPNlE5Dx7kzvXTizA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.4",
        "generator-function": "^2.0.0",
        "get-proto": "^1.0.1",
        "has-tostringtag": "^1.0.2",
        "safe-regex-test": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-glob": {
      "version": "4.0.3",
      "resolved": "https://registry.npmjs.org/is-glob/-/is-glob-4.0.3.tgz",
      "integrity": "sha512-xelSayHH36ZgE7ZWhli7pW34hNbNl8Ojv5KVmkJD4hBdD3th8Tfk9vYasLM+mXWOZhFkgZfxhLSnrwRr4elSSg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-extglob": "^2.1.1"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-map": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/is-map/-/is-map-2.0.3.tgz",
      "integrity": "sha512-1Qed0/Hr2m+YqxnM09CjA2d/i6YZNfF6R2oRAOj36eUdS6qIV/huPJNSEpKbupewFs+ZsJlxsjjPbc0/afW6Lw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-negative-zero": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/is-negative-zero/-/is-negative-zero-2.0.3.tgz",
      "integrity": "sha512-5KoIu2Ngpyek75jXodFvnafB6DJgr3u8uuK0LEZJjrU19DrMD3EVERaR8sjz8CCGgpZvxPl9SuE1GMVPFHx1mw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-number": {
      "version": "7.0.0",
      "resolved": "https://registry.npmjs.org/is-number/-/is-number-7.0.0.tgz",
      "integrity": "sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.12.0"
      }
    },
    "node_modules/is-number-object": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/is-number-object/-/is-number-object-1.1.1.tgz",
      "integrity": "sha512-lZhclumE1G6VYD8VHe35wFaIif+CTy5SJIi5+3y4psDgWu4wPDoBhF8NxUOinEc7pHgiTsT6MaBb92rKhhD+Xw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "has-tostringtag": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-path-inside": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/is-path-inside/-/is-path-inside-3.0.3.tgz",
      "integrity": "sha512-Fd4gABb+ycGAmKou8eMftCupSir5lRxqf4aD/vd0cD2qc4HL07OjCeuHMr8Ro4CoMaeCKDB0/ECBOVWjTwUvPQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/is-regex": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/is-regex/-/is-regex-1.2.1.tgz",
      "integrity": "sha512-MjYsKHO5O7mCsmRGxWcLWheFqN9DJ/2TmngvjKXihe6efViPqc274+Fx/4fYj/r03+ESvBdTXK0V6tA3rgez1g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "gopd": "^1.2.0",
        "has-tostringtag": "^1.0.2",
        "hasown": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-set": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/is-set/-/is-set-2.0.3.tgz",
      "integrity": "sha512-iPAjerrse27/ygGLxw+EBR9agv9Y6uLeYVJMu+QNCoouJ1/1ri0mGrcWpfCqFZuzzx3WjtwxG098X+n4OuRkPg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-shared-array-buffer": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/is-shared-array-buffer/-/is-shared-array-buffer-1.0.4.tgz",
      "integrity": "sha512-ISWac8drv4ZGfwKl5slpHG9OwPNty4jOWPRIhBpxOoD+hqITiwuipOQ2bNthAzwA3B4fIjO4Nln74N0S9byq8A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-string": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/is-string/-/is-string-1.1.1.tgz",
      "integrity": "sha512-BtEeSsoaQjlSPBemMQIrY1MY0uM6vnS1g5fmufYOtnxLGUZM2178PKbhsk7Ffv58IX+ZtcvoGwccYsh0PglkAA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "has-tostringtag": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-symbol": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/is-symbol/-/is-symbol-1.1.1.tgz",
      "integrity": "sha512-9gGx6GTtCQM73BgmHQXfDmLtfjjTUDSyoxTCbp5WtoixAhfgsDirWIcVQ/IHpvI5Vgd5i/J5F7B9cN/WlVbC/w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "has-symbols": "^1.1.0",
        "safe-regex-test": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-typed-array": {
      "version": "1.1.15",
      "resolved": "https://registry.npmjs.org/is-typed-array/-/is-typed-array-1.1.15.tgz",
      "integrity": "sha512-p3EcsicXjit7SaskXHs1hA91QxgTw46Fv6EFKKGS5DRFLD8yKnohjF3hxoju94b/OcMZoQukzpPpBE9uLVKzgQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "which-typed-array": "^1.1.16"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-weakmap": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/is-weakmap/-/is-weakmap-2.0.2.tgz",
      "integrity": "sha512-K5pXYOm9wqY1RgjpL3YTkF39tni1XajUIkawTLUo9EZEVUFga5gSQJF8nNS7ZwJQ02y+1YCNYcMh+HIf1ZqE+w==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-weakref": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/is-weakref/-/is-weakref-1.1.1.tgz",
      "integrity": "sha512-6i9mGWSlqzNMEqpCp93KwRS1uUOodk2OJ6b+sq7ZPDSy2WuI5NFIxp/254TytR8ftefexkWn5xNiHUNpPOfSew==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/is-weakset": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/is-weakset/-/is-weakset-2.0.4.tgz",
      "integrity": "sha512-mfcwb6IzQyOKTs84CQMrOwW4gQcaTOAWJ0zzJCl2WSPDrWk/OzDaImWFH3djXhb24g4eudZfLRozAvPGw4d9hQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "get-intrinsic": "^1.2.6"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/isarray": {
      "version": "2.0.5",
      "resolved": "https://registry.npmjs.org/isarray/-/isarray-2.0.5.tgz",
      "integrity": "sha512-xHjhDr3cNBK0BzdUJSPXZntQUx/mwMS5Rw4A7lPJ90XGAO6ISP/ePDNuo0vhqOZU+UD5JoodwCAAoZQd3FeAKw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/isexe": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/isexe/-/isexe-2.0.0.tgz",
      "integrity": "sha512-RHxMLp9lnKHGHRng9QFhRCMbYAcVpn69smSGcq3f36xjgVVWThj4qqLbTLlq7Ssj8B+fIQ1EuCEGI2lKsyQeIw==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/iterator.prototype": {
      "version": "1.1.5",
      "resolved": "https://registry.npmjs.org/iterator.prototype/-/iterator.prototype-1.1.5.tgz",
      "integrity": "sha512-H0dkQoCa3b2VEeKQBOxFph+JAbcrQdE7KC0UkqwpLmv2EC4P41QXP+rqo9wYodACiG5/WM5s9oDApTU8utwj9g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-data-property": "^1.1.4",
        "es-object-atoms": "^1.0.0",
        "get-intrinsic": "^1.2.6",
        "get-proto": "^1.0.0",
        "has-symbols": "^1.1.0",
        "set-function-name": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/jackspeak": {
      "version": "2.3.6",
      "resolved": "https://registry.npmjs.org/jackspeak/-/jackspeak-2.3.6.tgz",
      "integrity": "sha512-N3yCS/NegsOBokc8GAdM8UcmfsKiSS8cipheD/nivzr700H+nsMOxJjQnvwOcRYVuFkdH0wGUvW2WbXGmrZGbQ==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "dependencies": {
        "@isaacs/cliui": "^8.0.2"
      },
      "engines": {
        "node": ">=14"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      },
      "optionalDependencies": {
        "@pkgjs/parseargs": "^0.11.0"
      }
    },
    "node_modules/jiti": {
      "version": "1.21.7",
      "resolved": "https://registry.npmjs.org/jiti/-/jiti-1.21.7.tgz",
      "integrity": "sha512-/imKNG4EbWNrVjoNC/1H5/9GFy+tqjGBHCaSsN+P2RnPqjsLmv6UD3Ej+Kj8nBWaRAwyk7kK5ZUc+OEatnTR3A==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "jiti": "bin/jiti.js"
      }
    },
    "node_modules/js-tokens": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/js-tokens/-/js-tokens-4.0.0.tgz",
      "integrity": "sha512-RdJUflcE3cUzKiMqQgsCu06FPu9UdIJO0beYbPhHN4k6apgJtifcoCtT9bcxOpYBtpD2kCM6Sbzg4CausW/PKQ==",
      "license": "MIT"
    },
    "node_modules/js-yaml": {
      "version": "4.3.3",
      "resolved": "https://registry.npmjs.org/js-yaml/-/js-yaml-4.3.3.tgz",
      "integrity": "sha512-Ba8qCsNXxvfnGJyExbqwstn5IFwq8XC2HkzWmJasttDy0B+wDPhZ6CfwcSpSUcgjChic8VBPQG0yumFhofT0rQ==",
      "dev": true,
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/puzrin"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/nodeca"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "argparse": "^2.0.1"
      },
      "bin": {
        "js-yaml": "bin/js-yaml.js"
      }
    },
    "node_modules/json-buffer": {
      "version": "3.0.1",
      "resolved": "https://registry.npmjs.org/json-buffer/-/json-buffer-3.0.1.tgz",
      "integrity": "sha512-4bV5BfR2mqfQTJm+V5tPPdf+ZpuhiIvTuAB5g8kcrXOZpTT/QwwVRWBywX1ozr6lEuPdbHxwaJlm9G6mI2sfSQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/json-schema-traverse": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/json-schema-traverse/-/json-schema-traverse-0.4.1.tgz",
      "integrity": "sha512-xbbCH5dCYU5T8LcEhhuh7HJ88HXuW3qsI3Y0zOZFKfZEHcpWiHU/Jxzk629Brsab/mMiHQti9wMP+845RPe3Vg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/json-stable-stringify-without-jsonify": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/json-stable-stringify-without-jsonify/-/json-stable-stringify-without-jsonify-1.0.1.tgz",
      "integrity": "sha512-Bdboy+l7tA3OGW6FjyFHWkP5LuByj1Tk33Ljyq0axyzdk9//JSi2u3fP1QSmd1KNwq6VOKYGlAu87CisVir6Pw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/json5": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/json5/-/json5-1.0.2.tgz",
      "integrity": "sha512-g1MWMLBiz8FKi1e4w0UyVL3w+iJceWAFBAaBnnGKOpNa5f8TLktkbre1+s6oICydWAm+HRUGTmI+//xv2hvXYA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "minimist": "^1.2.0"
      },
      "bin": {
        "json5": "lib/cli.js"
      }
    },
    "node_modules/jsx-ast-utils": {
      "version": "3.3.5",
      "resolved": "https://registry.npmjs.org/jsx-ast-utils/-/jsx-ast-utils-3.3.5.tgz",
      "integrity": "sha512-ZZow9HBI5O6EPgSJLUb8n2NKgmVWTwCvHGwFuJlMjvLFqlGG6pjirPhtdsseaLZjSibD8eegzmYpUZwoIlj2cQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "array-includes": "^3.1.6",
        "array.prototype.flat": "^1.3.1",
        "object.assign": "^4.1.4",
        "object.values": "^1.1.6"
      },
      "engines": {
        "node": ">=4.0"
      }
    },
    "node_modules/keyv": {
      "version": "4.5.4",
      "resolved": "https://registry.npmjs.org/keyv/-/keyv-4.5.4.tgz",
      "integrity": "sha512-oxVHkHR/EJf2CNXnWxRLW6mg7JyCCUcG0DtEGmL2ctUo1PNTin1PUil+r/+4r5MpVgC/fn1kjsx7mjSujKqIpw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "json-buffer": "3.0.1"
      }
    },
    "node_modules/language-subtag-registry": {
      "version": "0.3.23",
      "resolved": "https://registry.npmjs.org/language-subtag-registry/-/language-subtag-registry-0.3.23.tgz",
      "integrity": "sha512-0K65Lea881pHotoGEa5gDlMxt3pctLi2RplBb7Ezh4rRdLEOtgi7n4EwK9lamnUCkKBqaeKRVebTq6BAxSkpXQ==",
      "dev": true,
      "license": "CC0-1.0"
    },
    "node_modules/language-tags": {
      "version": "1.0.9",
      "resolved": "https://registry.npmjs.org/language-tags/-/language-tags-1.0.9.tgz",
      "integrity": "sha512-MbjN408fEndfiQXbFQ1vnd+1NoLDsnQW41410oQBXiyXDMYH5z505juWa4KUE1LqxRC7DgOgZDbKLxHIwm27hA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "language-subtag-registry": "^0.3.20"
      },
      "engines": {
        "node": ">=0.10"
      }
    },
    "node_modules/levn": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/levn/-/levn-0.4.1.tgz",
      "integrity": "sha512-+bT2uH4E5LGE7h/n3evcS/sQlJXCpIp6ym8OWJ5eV6+67Dsql/LaaT7qJBAt2rzfoa/5QBGBhxDix1dMt2kQKQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "prelude-ls": "^1.2.1",
        "type-check": "~0.4.0"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/lilconfig": {
      "version": "3.1.5",
      "resolved": "https://registry.npmjs.org/lilconfig/-/lilconfig-3.1.5.tgz",
      "integrity": "sha512-aRAOI9Ia43ygL4o1EOmC/sc/0OFxrm7qcQngiIyWaqVnSnz932ybJ07zyCcgMNGSDP8Yxaf88Xj1zHEXmvQ4SA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=14"
      },
      "funding": {
        "url": "https://github.com/sponsors/antonk52"
      }
    },
    "node_modules/lines-and-columns": {
      "version": "1.2.4",
      "resolved": "https://registry.npmjs.org/lines-and-columns/-/lines-and-columns-1.2.4.tgz",
      "integrity": "sha512-7ylylesZQ/PV29jhEDl3Ufjo6ZX7gCqJr5F7PKrqc93v7fzSymt1BpwEU8nAUXs8qzzvqhbjhK5QZg6Mt/HkBg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/locate-path": {
      "version": "6.0.0",
      "resolved": "https://registry.npmjs.org/locate-path/-/locate-path-6.0.0.tgz",
      "integrity": "sha512-iPZK6eYjbxRu3uB4/WZ3EsEIMJFMqAoopl3R+zuq0UjcAm/MO6KCweDgPfP3elTztoKP3KtnVHxTn2NHBSDVUw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "p-locate": "^5.0.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/lodash": {
      "version": "4.18.1",
      "resolved": "https://registry.npmjs.org/lodash/-/lodash-4.18.1.tgz",
      "integrity": "sha512-dMInicTPVE8d1e5otfwmmjlxkZoUpiVLwyeTdUsi/Caj/gfzzblBcCE5sRHV/AsjuCmxWrte2TNGSYuCeCq+0Q==",
      "license": "MIT"
    },
    "node_modules/lodash.merge": {
      "version": "4.6.2",
      "resolved": "https://registry.npmjs.org/lodash.merge/-/lodash.merge-4.6.2.tgz",
      "integrity": "sha512-0KpjqXRVvrYyCsX1swR/XTK0va6VQkQM6MNo7PqW77ByjAhoARA8EfrP1N4+KlKj8YS0ZUCtRT/YUuhyYDujIQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/loose-envify": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/loose-envify/-/loose-envify-1.4.0.tgz",
      "integrity": "sha512-lyuxPGr/Wfhrlem2CL/UcnUc1zcqKAImBDzukY7Y5F/yQiNdko6+fRLevlw1HgMySw7f611UIY408EtxRSoK3Q==",
      "license": "MIT",
      "dependencies": {
        "js-tokens": "^3.0.0 || ^4.0.0"
      },
      "bin": {
        "loose-envify": "cli.js"
      }
    },
    "node_modules/lru-cache": {
      "version": "10.4.3",
      "resolved": "https://registry.npmjs.org/lru-cache/-/lru-cache-10.4.3.tgz",
      "integrity": "sha512-JNAzZcXrCt42VGLuYz0zfAzDfAvJWW6AfYlDBQyDV5DClI2m5sAmK+OIO7s59XfsRsWHp02jAJrRadPRGTt6SQ==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/lucide-react": {
      "version": "0.468.0",
      "resolved": "https://registry.npmjs.org/lucide-react/-/lucide-react-0.468.0.tgz",
      "integrity": "sha512-6koYRhnM2N0GGZIdXzSeiNwguv1gt/FAjZOiPl76roBi3xKEXa4WmfpxgQwTTL4KipXjefrnf3oV4IsYhi4JFA==",
      "license": "ISC",
      "peerDependencies": {
        "react": "^16.5.1 || ^17.0.0 || ^18.0.0 || ^19.0.0-rc"
      }
    },
    "node_modules/math-intrinsics": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/math-intrinsics/-/math-intrinsics-1.1.0.tgz",
      "integrity": "sha512-/IXtbwEk5HTPyEwyKX6hGkYXxM9nbj64B+ilVJnC/R6B0pH5G4V3b0pVbL7DBj4tkhBAppbQUlf6F6Xl9LHu1g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/merge2": {
      "version": "1.4.1",
      "resolved": "https://registry.npmjs.org/merge2/-/merge2-1.4.1.tgz",
      "integrity": "sha512-8q7VEgMJW4J8tcfVPy8g09NcQwZdbwFEqhe/WZkoIzjn/3TGDwtOCYtXGxA3O8tPzpczCCDgv+P2P5y00ZJOOg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/micromatch": {
      "version": "4.0.8",
      "resolved": "https://registry.npmjs.org/micromatch/-/micromatch-4.0.8.tgz",
      "integrity": "sha512-PXwfBhYu0hBCPw8Dn0E+WDYb7af3dSLVWKi3HGv84IdF4TyFoC0ysxFd0Goxw7nSv4T/PzEJQxsYsEiFCKo2BA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "braces": "^3.0.3",
        "picomatch": "^2.3.1"
      },
      "engines": {
        "node": ">=8.6"
      }
    },
    "node_modules/minimatch": {
      "version": "3.1.5",
      "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-3.1.5.tgz",
      "integrity": "sha512-VgjWUsnnT6n+NUk6eZq77zeFdpW2LWDzP6zFGrCbHXiYNul5Dzqk2HHQ5uFH2DNW5Xbp8+jVzaeNt94ssEEl4w==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "brace-expansion": "^1.1.7"
      },
      "engines": {
        "node": "*"
      }
    },
    "node_modules/minimist": {
      "version": "1.2.8",
      "resolved": "https://registry.npmjs.org/minimist/-/minimist-1.2.8.tgz",
      "integrity": "sha512-2yyAR8qBkN3YuheJanUpWC5U3bb5osDywNB8RzDVlDwDHbocAJveqqj1u8+SVD7jkWT4yvsHCpWqqWqAxb0zCA==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/minipass": {
      "version": "7.1.3",
      "resolved": "https://registry.npmjs.org/minipass/-/minipass-7.1.3.tgz",
      "integrity": "sha512-tEBHqDnIoM/1rXME1zgka9g6Q2lcoCkxHLuc7ODJ5BxbP5d4c2Z5cGgtXAku59200Cx7diuHTOYfSBD8n6mm8A==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "engines": {
        "node": ">=16 || 14 >=14.17"
      }
    },
    "node_modules/motion-dom": {
      "version": "11.18.1",
      "resolved": "https://registry.npmjs.org/motion-dom/-/motion-dom-11.18.1.tgz",
      "integrity": "sha512-g76KvA001z+atjfxczdRtw/RXOM3OMSdd1f4DL77qCTF/+avrRJiawSG4yDibEQ215sr9kpinSlX2pCTJ9zbhw==",
      "license": "MIT",
      "dependencies": {
        "motion-utils": "^11.18.1"
      }
    },
    "node_modules/motion-utils": {
      "version": "11.18.1",
      "resolved": "https://registry.npmjs.org/motion-utils/-/motion-utils-11.18.1.tgz",
      "integrity": "sha512-49Kt+HKjtbJKLtgO/LKj9Ld+6vw9BjH5d9sc40R/kVyH8GLAXgT42M2NnuPcJNuA3s9ZfZBUcwIgpmZWGEE+hA==",
      "license": "MIT"
    },
    "node_modules/ms": {
      "version": "2.1.3",
      "resolved": "https://registry.npmjs.org/ms/-/ms-2.1.3.tgz",
      "integrity": "sha512-6FlzubTLZG3J2a/NVCAleEhjzq5oxgHyaCU9yYXvcLsvoVaHJq/s5xXI6/XXP6tz7R9xAOtHnSO/tXtF3WRTlA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/mz": {
      "version": "2.7.0",
      "resolved": "https://registry.npmjs.org/mz/-/mz-2.7.0.tgz",
      "integrity": "sha512-z81GNO7nnYMEhrGh9LeymoE4+Yr0Wn5McHIZMK5cfQCl+NDX08sCZgUc9/6MHni9IWuFLm1Z3HTCXu2z9fN62Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "any-promise": "^1.0.0",
        "object-assign": "^4.0.1",
        "thenify-all": "^1.0.0"
      }
    },
    "node_modules/nanoid": {
      "version": "3.3.20",
      "resolved": "https://registry.npmjs.org/nanoid/-/nanoid-3.3.20.tgz",
      "integrity": "sha512-uKdg2G3GNCKQn9byYOpxbGqrT2fGO5KRt5J/8b3pok8rT6qxGWF6hxMyJiEYtAf+FVyYuD9hRaDqX5uPFYJ4ZQ==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "bin": {
        "nanoid": "bin/nanoid.cjs"
      },
      "engines": {
        "node": "^10 || ^12 || ^13.7 || ^14 || >=15.0.1"
      }
    },
    "node_modules/napi-postinstall": {
      "version": "0.3.8",
      "resolved": "https://registry.npmjs.org/napi-postinstall/-/napi-postinstall-0.3.8.tgz",
      "integrity": "sha512-dHbDC5V1g/EI8OLEtL4Iuwbu0fgzmyykxenn2KnlsX9XdhTXL3gWnfbbP+ab+oUcgV6CFpb8QGyQt/ZXA0UXig==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "napi-patch": "lib/patch.js",
        "napi-postinstall": "lib/cli.js"
      },
      "engines": {
        "node": "^12.20.0 || ^14.18.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/napi-postinstall"
      }
    },
    "node_modules/natural-compare": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/natural-compare/-/natural-compare-1.4.0.tgz",
      "integrity": "sha512-OWND8ei3VtNC9h7V60qff3SVobHr996CTwgxubgyQYEpg290h9J0buyECNNJexkFm5sOajh5G116RYA1c8ZMSw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/next": {
      "version": "14.2.35",
      "resolved": "https://registry.npmjs.org/next/-/next-14.2.35.tgz",
      "integrity": "sha512-KhYd2Hjt/O1/1aZVX3dCwGXM1QmOV4eNM2UTacK5gipDdPN/oHHK/4oVGy7X8GMfPMsUTUEmGlsy0EY1YGAkig==",
      "license": "MIT",
      "dependencies": {
        "@next/env": "14.2.35",
        "@swc/helpers": "0.5.5",
        "busboy": "1.6.0",
        "caniuse-lite": "^1.0.30001579",
        "graceful-fs": "^4.2.11",
        "postcss": "8.4.31",
        "styled-jsx": "5.1.1"
      },
      "bin": {
        "next": "dist/bin/next"
      },
      "engines": {
        "node": ">=18.17.0"
      },
      "optionalDependencies": {
        "@next/swc-darwin-arm64": "14.2.33",
        "@next/swc-darwin-x64": "14.2.33",
        "@next/swc-linux-arm64-gnu": "14.2.33",
        "@next/swc-linux-arm64-musl": "14.2.33",
        "@next/swc-linux-x64-gnu": "14.2.33",
        "@next/swc-linux-x64-musl": "14.2.33",
        "@next/swc-win32-arm64-msvc": "14.2.33",
        "@next/swc-win32-ia32-msvc": "14.2.33",
        "@next/swc-win32-x64-msvc": "14.2.33"
      },
      "peerDependencies": {
        "@opentelemetry/api": "^1.1.0",
        "@playwright/test": "^1.41.2",
        "react": "^18.2.0",
        "react-dom": "^18.2.0",
        "sass": "^1.3.0"
      },
      "peerDependenciesMeta": {
        "@opentelemetry/api": {
          "optional": true
        },
        "@playwright/test": {
          "optional": true
        },
        "sass": {
          "optional": true
        }
      }
    },
    "node_modules/next/node_modules/postcss": {
      "version": "8.4.31",
      "resolved": "https://registry.npmjs.org/postcss/-/postcss-8.4.31.tgz",
      "integrity": "sha512-PS08Iboia9mts/2ygV3eLpY5ghnUcfLV/EXTOW1E2qYxJKGGBUtNjN76FYHnMs36RmARn41bC0AZmn+rR0OVpQ==",
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/postcss"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "nanoid": "^3.3.6",
        "picocolors": "^1.0.0",
        "source-map-js": "^1.0.2"
      },
      "engines": {
        "node": "^10 || ^12 || >=14"
      }
    },
    "node_modules/node-exports-info": {
      "version": "1.6.2",
      "resolved": "https://registry.npmjs.org/node-exports-info/-/node-exports-info-1.6.2.tgz",
      "integrity": "sha512-kXs9Go0cah0qHVV2v389IXQLdLCeE1xfFtjOAF+iobu0OIoG1pje8At2vMHyaPMiPMnG/LWP50twML21eMcAag==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "array.prototype.flatmap": "^1.3.3",
        "es-errors": "^1.3.0",
        "object.entries": "^1.1.9",
        "semver": "^6.3.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/node-exports-info/node_modules/semver": {
      "version": "6.3.2",
      "resolved": "https://registry.npmjs.org/semver/-/semver-6.3.2.tgz",
      "integrity": "sha512-GYrCADwpu6yV5OAvchkQ27Z5wwMxWAEMg5NNWjyHh/5DboFFqbdbvYNIvZouQpxXyeMPoTOh0vdPYKlf0ZswdQ==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      }
    },
    "node_modules/node-releases": {
      "version": "2.0.69",
      "resolved": "https://registry.npmjs.org/node-releases/-/node-releases-2.0.69.tgz",
      "integrity": "sha512-d5F42lBs2joQkGNrIMVwWvM9wfSqvU/a3Lg+1GJMbNhflgOE6riYjwjkfCyNzNpvblWPeLIUn5Z78Rx6mAGXBg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/normalize-path": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/normalize-path/-/normalize-path-3.0.0.tgz",
      "integrity": "sha512-6eZs5Ls3WtCisHWp9S2GUy8dqkpGi4BVSz3GaqiE6ezub0512ESztXUwUB6C6IKbQkY2Pnb/mD4WYojCRwcwLA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/object-assign": {
      "version": "4.1.1",
      "resolved": "https://registry.npmjs.org/object-assign/-/object-assign-4.1.1.tgz",
      "integrity": "sha512-rJgTQnkUnH1sFw8yT6VSU3zD3sWmu6sZhIseY8VX+GRu3P6F7Fu+JNDoXfklElbLJSnc3FUQHVe4cU5hj+BcUg==",
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/object-hash": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/object-hash/-/object-hash-3.0.0.tgz",
      "integrity": "sha512-RSn9F68PjH9HqtltsSnqYC1XXoWe9Bju5+213R98cNGttag9q9yAOTzdbsqvIa7aNm5WffBZFpWYr2aWrklWAw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/object-inspect": {
      "version": "1.14.0",
      "resolved": "https://registry.npmjs.org/object-inspect/-/object-inspect-1.14.0.tgz",
      "integrity": "sha512-IVgHNlp/jwQX271+Xzoq9LZNTWXxZK+cEOrGBOBxXNbn7fapnZ+Ts6TVMgNOuAezwG2wdtnMX97tTPK6VEnuOQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/object-keys": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/object-keys/-/object-keys-1.1.1.tgz",
      "integrity": "sha512-NuAESUOUMrlIXOfHKzD6bpPu3tYt3xvjNdRIQ+FeT0lNb4K8WR70CaDxhuNguS2XG+GjkyMwOzsN5ZktImfhLA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/object.assign": {
      "version": "4.1.7",
      "resolved": "https://registry.npmjs.org/object.assign/-/object.assign-4.1.7.tgz",
      "integrity": "sha512-nK28WOo+QIjBkDduTINE4JkF/UJJKyf2EJxvJKfblDpyg0Q+pkOHNTL0Qwy6NP6FhE/EnzV73BxxqcJaXY9anw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.3",
        "define-properties": "^1.2.1",
        "es-object-atoms": "^1.0.0",
        "has-symbols": "^1.1.0",
        "object-keys": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/object.entries": {
      "version": "1.1.9",
      "resolved": "https://registry.npmjs.org/object.entries/-/object.entries-1.1.9.tgz",
      "integrity": "sha512-8u/hfXFRBD1O0hPUjioLhoWFHRmt6tKA4/vZPyckBr18l1KE9uHrFaFaUi8MDRTpi4uak2goyPTSNJLXX2k2Hw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-object-atoms": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/object.fromentries": {
      "version": "2.0.8",
      "resolved": "https://registry.npmjs.org/object.fromentries/-/object.fromentries-2.0.8.tgz",
      "integrity": "sha512-k6E21FzySsSK5a21KRADBd/NGneRegFO5pLHfdQLpRDETUNJueLXs3WCzyQ3tFRDYgbq3KHGXfTbi2bs8WQ6rQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.2",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/object.groupby": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/object.groupby/-/object.groupby-1.0.3.tgz",
      "integrity": "sha512-+Lhy3TQTuzXI5hevh8sBGqbmurHbbIjAi0Z4S63nthVLmLxfbj4T54a4CfZrXIrt9iP4mVAPYMo/v99taj3wjQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/object.values": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/object.values/-/object.values-1.2.1.tgz",
      "integrity": "sha512-gXah6aZrcUxjWg2zR2MwouP2eHlCBzdV4pygudehaKXSGW4v2AsRQUK+lwwXhii6KFZcunEnmSUoYp5CXibxtA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "call-bound": "^1.0.3",
        "define-properties": "^1.2.1",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/once": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/once/-/once-1.4.0.tgz",
      "integrity": "sha512-lNaJgI+2Q5URQBkccEKHTQOPaXdUxnZZElQTZY0MFUAuaEqe1E+Nyvgdz/aIyNi6Z9MzO5dv1H8n58/GELp3+w==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "wrappy": "1"
      }
    },
    "node_modules/optionator": {
      "version": "0.9.4",
      "resolved": "https://registry.npmjs.org/optionator/-/optionator-0.9.4.tgz",
      "integrity": "sha512-6IpQ7mKUxRcZNLIObR0hz7lxsapSSIYNZJwXPGeF0mTVqGKFIXj1DQcMoT22S3ROcLyY/rz0PWaWZ9ayWmad9g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "deep-is": "^0.1.3",
        "fast-levenshtein": "^2.0.6",
        "levn": "^0.4.1",
        "prelude-ls": "^1.2.1",
        "type-check": "^0.4.0",
        "word-wrap": "^1.2.5"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/own-keys": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/own-keys/-/own-keys-1.0.2.tgz",
      "integrity": "sha512-19YVAg7T+WTrxggPukVq7DjTv6+PJ867TmhCvBsYwmbFCsZd344rq2Ld1p0wo8f8Qrrhgp82c6FJRqdXWtSEhg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.4",
        "get-intrinsic": "^1.3.0",
        "object-keys": "^1.1.1",
        "safe-push-apply": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/p-limit": {
      "version": "3.1.0",
      "resolved": "https://registry.npmjs.org/p-limit/-/p-limit-3.1.0.tgz",
      "integrity": "sha512-TYOanM3wGwNGsZN2cVTYPArw454xnXj5qmWF1bEoAc4+cU/ol7GVh7odevjp1FNHduHc3KZMcFduxU5Xc6uJRQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "yocto-queue": "^0.1.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/p-locate": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/p-locate/-/p-locate-5.0.0.tgz",
      "integrity": "sha512-LaNjtRWUBY++zB5nE/NwcaoMylSPk+S+ZHNB1TzdbMJMny6dynpAGt7X/tl/QYq3TIeE6nxHppbo2LGymrG5Pw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "p-limit": "^3.0.2"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/parent-module": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/parent-module/-/parent-module-1.0.1.tgz",
      "integrity": "sha512-GQ2EWRpQV8/o+Aw8YqtfZZPfNRWZYkbidE9k5rpl/hC3vtHHBfGm2Ifi6qWV+coDGkrUKZAxE3Lot5kcsRlh+g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "callsites": "^3.0.0"
      },
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/path-exists": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/path-exists/-/path-exists-4.0.0.tgz",
      "integrity": "sha512-ak9Qy5Q7jYb2Wwcey5Fpvg2KoAc/ZIhLSLOSBmRmygPsGwkVVt0fZa0qrtMz+m6tJTAHfZQ8FnmB4MG4LWy7/w==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/path-is-absolute": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/path-is-absolute/-/path-is-absolute-1.0.1.tgz",
      "integrity": "sha512-AVbw3UJ2e9bq64vSaS9Am0fje1Pa8pbGqTTsmXfaIiMpnr5DlDhfJOuLj9Sf95ZPVDAUerDfEk88MPmPe7UCQg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/path-key": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/path-key/-/path-key-3.1.1.tgz",
      "integrity": "sha512-ojmeN0qd+y0jszEtoY48r0Peq5dwMEkIlCOu6Q5f41lfkswXuKtYrhgoTpLnyIcHm24Uhqx+5Tqm2InSwLhE6Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/path-parse": {
      "version": "1.0.7",
      "resolved": "https://registry.npmjs.org/path-parse/-/path-parse-1.0.7.tgz",
      "integrity": "sha512-LDJzPVEEEPR+y48z93A0Ed0yXb8pAByGWo/k5YYdYgpY2/2EsOsksJrq7lOHxryrVOn1ejG6oAp8ahvOIQD8sw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/path-scurry": {
      "version": "1.11.1",
      "resolved": "https://registry.npmjs.org/path-scurry/-/path-scurry-1.11.1.tgz",
      "integrity": "sha512-Xa4Nw17FS9ApQFJ9umLiJS4orGjm7ZzwUrwamcGQuHSzDyth9boKDaycYdDcZDuqYATXw4HFXgaqWTctW/v1HA==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "dependencies": {
        "lru-cache": "^10.2.0",
        "minipass": "^5.0.0 || ^6.0.2 || ^7.0.0"
      },
      "engines": {
        "node": ">=16 || 14 >=14.18"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/picocolors": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/picocolors/-/picocolors-1.1.1.tgz",
      "integrity": "sha512-xceH2snhtb5M9liqDsmEw56le376mTZkEX/jEb/RxNFyegNul7eNslCXP9FDj/Lcu0X8KEyMceP2ntpaHrDEVA==",
      "license": "ISC"
    },
    "node_modules/picomatch": {
      "version": "2.3.2",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-2.3.2.tgz",
      "integrity": "sha512-V7+vQEJ06Z+c5tSye8S+nHUfI51xoXIXjHQ99cQtKUkQqqO1kO/KCJUfZXuB47h/YBlDhah2H3hdUGXn8ie0oA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/pirates": {
      "version": "4.0.7",
      "resolved": "https://registry.npmjs.org/pirates/-/pirates-4.0.7.tgz",
      "integrity": "sha512-TfySrs/5nm8fQJDcBDuUng3VOUKsd7S+zqvbOTiGXHfxX4wK31ard+hoNuvkicM/2YFzlpDgABOevKSsB4G/FA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/possible-typed-array-names": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/possible-typed-array-names/-/possible-typed-array-names-1.1.0.tgz",
      "integrity": "sha512-/+5VFTchJDoVj3bhoqi6UeymcD00DAwb1nJwamzPvHEszJ4FpF6SNNbUbOS8yI56qHzdV8eK0qEfOSiodkTdxg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/postcss": {
      "version": "8.5.34",
      "resolved": "https://registry.npmjs.org/postcss/-/postcss-8.5.34.tgz",
      "integrity": "sha512-P1Qzj0XXZjMda74C7qiVnBG90UKNbyNUAOeQRBW8X63RsIMV57gevRqjnkELdwtZ/S2/uQFksJhmwuN8xShLPw==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/postcss"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "nanoid": "^3.3.20",
        "picocolors": "^1.1.1",
        "source-map-js": "^1.2.4"
      },
      "engines": {
        "node": "^10 || ^12 || >=14"
      }
    },
    "node_modules/postcss-import": {
      "version": "15.1.0",
      "resolved": "https://registry.npmjs.org/postcss-import/-/postcss-import-15.1.0.tgz",
      "integrity": "sha512-hpr+J05B2FVYUAXHeK1YyI267J/dDDhMU6B6civm8hSY1jYJnBXxzKDKDswzJmtLHryrjhnDjqqp/49t8FALew==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "postcss-value-parser": "^4.0.0",
        "read-cache": "^1.0.0",
        "resolve": "^1.1.7"
      },
      "engines": {
        "node": ">=14.0.0"
      },
      "peerDependencies": {
        "postcss": "^8.0.0"
      }
    },
    "node_modules/postcss-import/node_modules/resolve": {
      "version": "1.22.14",
      "resolved": "https://registry.npmjs.org/resolve/-/resolve-1.22.14.tgz",
      "integrity": "sha512-1ZjYvR9sbkiwC5+9QHetqW5HmA2pHRMaoupD01t2HlYnV/vydC2zPwLixhsMieSWVZt0JJRg5LVIk0Ow1D/TrA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "is-core-module": "^2.18.0",
        "path-parse": "^1.0.7",
        "supports-preserve-symlinks-flag": "^1.0.0"
      },
      "bin": {
        "resolve": "bin/resolve"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/postcss-js": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/postcss-js/-/postcss-js-4.1.0.tgz",
      "integrity": "sha512-oIAOTqgIo7q2EOwbhb8UalYePMvYoIeRY2YKntdpFQXNosSu3vLrniGgmH9OKs/qAkfoj5oB3le/7mINW1LCfw==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "camelcase-css": "^2.0.1"
      },
      "engines": {
        "node": "^12 || ^14 || >= 16"
      },
      "peerDependencies": {
        "postcss": "^8.4.21"
      }
    },
    "node_modules/postcss-load-config": {
      "version": "6.0.1",
      "resolved": "https://registry.npmjs.org/postcss-load-config/-/postcss-load-config-6.0.1.tgz",
      "integrity": "sha512-oPtTM4oerL+UXmx+93ytZVN82RrlY/wPUV8IeDxFrzIjXOLF1pN+EmKPLbubvKHT2HC20xXsCAH2Z+CKV6Oz/g==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "lilconfig": "^3.1.1"
      },
      "engines": {
        "node": ">= 18"
      },
      "peerDependencies": {
        "jiti": ">=1.21.0",
        "postcss": ">=8.0.9",
        "tsx": "^4.8.1",
        "yaml": "^2.4.2"
      },
      "peerDependenciesMeta": {
        "jiti": {
          "optional": true
        },
        "postcss": {
          "optional": true
        },
        "tsx": {
          "optional": true
        },
        "yaml": {
          "optional": true
        }
      }
    },
    "node_modules/postcss-nested": {
      "version": "6.2.0",
      "resolved": "https://registry.npmjs.org/postcss-nested/-/postcss-nested-6.2.0.tgz",
      "integrity": "sha512-HQbt28KulC5AJzG+cZtj9kvKB93CFCdLvog1WFLf1D+xmMvPGlBstkpTEZfK5+AN9hfJocyBFCNiqyS48bpgzQ==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "postcss-selector-parser": "^6.1.1"
      },
      "engines": {
        "node": ">=12.0"
      },
      "peerDependencies": {
        "postcss": "^8.2.14"
      }
    },
    "node_modules/postcss-selector-parser": {
      "version": "6.1.6",
      "resolved": "https://registry.npmjs.org/postcss-selector-parser/-/postcss-selector-parser-6.1.6.tgz",
      "integrity": "sha512-BK87/Qgti3DIcgS2PaCVoteFIkjIFvCJBizZDIVSjdlFNg4Jv+SRqbN2JONb/qQUH4ZFqfXYF+izg15W2HVRvA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "util-deprecate": "^1.0.2"
      },
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/postcss-value-parser": {
      "version": "4.2.0",
      "resolved": "https://registry.npmjs.org/postcss-value-parser/-/postcss-value-parser-4.2.0.tgz",
      "integrity": "sha512-1NNCs6uurfkVbeXG4S8JFT9t19m45ICnif8zWLd5oPSZ50QnwMfK+H3jv408d4jw/7Bttv5axS5IiHoLaVNHeQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/prelude-ls": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/prelude-ls/-/prelude-ls-1.2.1.tgz",
      "integrity": "sha512-vkcDPrRZo1QZLbn5RLGPpg/WmIQ65qoWWhcGKf/b5eplkkarX0m9z8ppCat4mlOqUsWpyNuYgO3VRyrYHSzX5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/prop-types": {
      "version": "15.8.1",
      "resolved": "https://registry.npmjs.org/prop-types/-/prop-types-15.8.1.tgz",
      "integrity": "sha512-oj87CgZICdulUohogVAR7AjlC0327U4el4L6eAvOqCeudMDVU0NThNaV+b9Df4dXgSP1gXMTnPdhfe/2qDH5cg==",
      "license": "MIT",
      "dependencies": {
        "loose-envify": "^1.4.0",
        "object-assign": "^4.1.1",
        "react-is": "^16.13.1"
      }
    },
    "node_modules/punycode": {
      "version": "2.3.1",
      "resolved": "https://registry.npmjs.org/punycode/-/punycode-2.3.1.tgz",
      "integrity": "sha512-vYt7UD1U9Wg6138shLtLOvdAu+8DsC/ilFtEVHcH+wydcSpNE20AfSOduf6MkRFahL5FY7X1oU7nKVZFtfq8Fg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/queue-microtask": {
      "version": "1.2.3",
      "resolved": "https://registry.npmjs.org/queue-microtask/-/queue-microtask-1.2.3.tgz",
      "integrity": "sha512-NuaNSa6flKT5JaSYQzJok04JzTL1CA6aGhv5rfLW3PgqA+M2ChpZQnAC8h8i4ZFkBS8X5RqkDBHA7r4hej3K9A==",
      "dev": true,
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/feross"
        },
        {
          "type": "patreon",
          "url": "https://www.patreon.com/feross"
        },
        {
          "type": "consulting",
          "url": "https://feross.org/support"
        }
      ],
      "license": "MIT"
    },
    "node_modules/react": {
      "version": "18.3.1",
      "resolved": "https://registry.npmjs.org/react/-/react-18.3.1.tgz",
      "integrity": "sha512-wS+hAgJShR0KhEvPJArfuPVN1+Hz1t0Y6n5jLrGQbkb4urgPE/0Rve+1kMB1v/oWgHgm4WIcV+i7F2pTVj+2iQ==",
      "license": "MIT",
      "dependencies": {
        "loose-envify": "^1.1.0"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/react-dom": {
      "version": "18.3.1",
      "resolved": "https://registry.npmjs.org/react-dom/-/react-dom-18.3.1.tgz",
      "integrity": "sha512-5m4nQKp+rZRb09LNH59GM4BxTh9251/ylbKIbpe7TpGxfJ+9kv6BLkLBXIjjspbgbnIBNqlI23tRnTWT0snUIw==",
      "license": "MIT",
      "dependencies": {
        "loose-envify": "^1.1.0",
        "scheduler": "^0.23.2"
      },
      "peerDependencies": {
        "react": "^18.3.1"
      }
    },
    "node_modules/react-is": {
      "version": "16.13.1",
      "resolved": "https://registry.npmjs.org/react-is/-/react-is-16.13.1.tgz",
      "integrity": "sha512-24e6ynE2H+OKt4kqsOvNd8kBpV65zoxbA4BVsEOB3ARVWQki/DHzaUoC5KuON/BiccDaCCTZBuOcfZs70kR8bQ==",
      "license": "MIT"
    },
    "node_modules/react-smooth": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/react-smooth/-/react-smooth-4.0.4.tgz",
      "integrity": "sha512-gnGKTpYwqL0Iii09gHobNolvX4Kiq4PKx6eWBCYYix+8cdw+cGo3do906l1NBPKkSWx1DghC1dlWG9L2uGd61Q==",
      "license": "MIT",
      "dependencies": {
        "fast-equals": "^5.0.1",
        "prop-types": "^15.8.1",
        "react-transition-group": "^4.4.5"
      },
      "peerDependencies": {
        "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0",
        "react-dom": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0"
      }
    },
    "node_modules/react-transition-group": {
      "version": "4.4.5",
      "resolved": "https://registry.npmjs.org/react-transition-group/-/react-transition-group-4.4.5.tgz",
      "integrity": "sha512-pZcd1MCJoiKiBR2NRxeCRg13uCXbydPnmB4EOeRrY7480qNWO8IIgQG6zlDkm6uRMsURXPuKq0GWtiM59a5Q6g==",
      "license": "BSD-3-Clause",
      "dependencies": {
        "@babel/runtime": "^7.5.5",
        "dom-helpers": "^5.0.1",
        "loose-envify": "^1.4.0",
        "prop-types": "^15.6.2"
      },
      "peerDependencies": {
        "react": ">=16.6.0",
        "react-dom": ">=16.6.0"
      }
    },
    "node_modules/read-cache": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/read-cache/-/read-cache-1.0.2.tgz",
      "integrity": "sha512-/peqiBB/n07gQGLsWaHho3WfvUyRscw0gYTsEFMhrIe/nWLkYaf5SbKYjGYqtRV3aPwykJgF2VEMo1ac4bnsGA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/readdirp": {
      "version": "3.6.0",
      "resolved": "https://registry.npmjs.org/readdirp/-/readdirp-3.6.0.tgz",
      "integrity": "sha512-hOS089on8RduqdbhvQ5Z37A0ESjsqz6qnRcffsMU3495FuTdqSm+7bhJ29JvIOsBDEEnan5DPu9t3To9VRlMzA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "picomatch": "^2.2.1"
      },
      "engines": {
        "node": ">=8.10.0"
      }
    },
    "node_modules/recharts": {
      "version": "2.15.4",
      "resolved": "https://registry.npmjs.org/recharts/-/recharts-2.15.4.tgz",
      "integrity": "sha512-UT/q6fwS3c1dHbXv2uFgYJ9BMFHu3fwnd7AYZaEQhXuYQ4hgsxLvsUXzGdKeZrW5xopzDCvuA2N41WJ88I7zIw==",
      "deprecated": "1.x and 2.x branches are no longer active. Bump to Recharts v3 to receive latest features and bugfixes. See https://github.com/recharts/recharts/wiki/3.0-migration-guide",
      "license": "MIT",
      "dependencies": {
        "clsx": "^2.0.0",
        "eventemitter3": "^4.0.1",
        "lodash": "^4.17.21",
        "react-is": "^18.3.1",
        "react-smooth": "^4.0.4",
        "recharts-scale": "^0.4.4",
        "tiny-invariant": "^1.3.1",
        "victory-vendor": "^36.6.8"
      },
      "engines": {
        "node": ">=14"
      },
      "peerDependencies": {
        "react": "^16.0.0 || ^17.0.0 || ^18.0.0 || ^19.0.0",
        "react-dom": "^16.0.0 || ^17.0.0 || ^18.0.0 || ^19.0.0"
      }
    },
    "node_modules/recharts-scale": {
      "version": "0.4.5",
      "resolved": "https://registry.npmjs.org/recharts-scale/-/recharts-scale-0.4.5.tgz",
      "integrity": "sha512-kivNFO+0OcUNu7jQquLXAxz1FIwZj8nrj+YkOKc5694NbjCvcT6aSZiIzNzd2Kul4o4rTto8QVR9lMNtxD4G1w==",
      "license": "MIT",
      "dependencies": {
        "decimal.js-light": "^2.4.1"
      }
    },
    "node_modules/recharts/node_modules/react-is": {
      "version": "18.3.1",
      "resolved": "https://registry.npmjs.org/react-is/-/react-is-18.3.1.tgz",
      "integrity": "sha512-/LLMVyas0ljjAtoYiPqYiL8VWXzUUdThrmU5+n20DZv+a+ClRoevUzw5JxU+Ieh5/c87ytoTBV9G1FiKfNJdmg==",
      "license": "MIT"
    },
    "node_modules/reflect.getprototypeof": {
      "version": "1.0.10",
      "resolved": "https://registry.npmjs.org/reflect.getprototypeof/-/reflect.getprototypeof-1.0.10.tgz",
      "integrity": "sha512-00o4I+DVrefhv+nX0ulyi3biSHCPDe+yLv5o/p6d/UVlirijB8E16FtfwSAi4g3tcqrQ4lRAqQSoFEZJehYEcw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.9",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.0.0",
        "get-intrinsic": "^1.2.7",
        "get-proto": "^1.0.1",
        "which-builtin-type": "^1.2.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/regexp.prototype.flags": {
      "version": "1.5.4",
      "resolved": "https://registry.npmjs.org/regexp.prototype.flags/-/regexp.prototype.flags-1.5.4.tgz",
      "integrity": "sha512-dYqgNSZbDwkaJ2ceRd9ojCGjBq+mOm9LmtXnAnEGyHhN/5R7iDW2TRw3h+o/jCFxus3P2LfWIIiwowAjANm7IA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "define-properties": "^1.2.1",
        "es-errors": "^1.3.0",
        "get-proto": "^1.0.1",
        "gopd": "^1.2.0",
        "set-function-name": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/resolve": {
      "version": "2.0.0-next.7",
      "resolved": "https://registry.npmjs.org/resolve/-/resolve-2.0.0-next.7.tgz",
      "integrity": "sha512-tqt+NBWwyaMgw3zDsnygx4CByWjQEJHOPMdslYhppaQSJUtL/D4JO9CcBBlhPoI8lz9oJIDXkwXfhF4aWqP8xQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "is-core-module": "^2.16.2",
        "node-exports-info": "^1.6.0",
        "object-keys": "^1.1.1",
        "path-parse": "^1.0.7",
        "supports-preserve-symlinks-flag": "^1.0.0"
      },
      "bin": {
        "resolve": "bin/resolve"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/resolve-from": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/resolve-from/-/resolve-from-4.0.0.tgz",
      "integrity": "sha512-pb/MYmXstAkysRFx8piNI1tGFNQIFA3vkE3Gq4EuA1dF6gHp/+vgZqsCGJapvy8N3Q+4o7FwvquPJcnZ7RYy4g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/resolve-pkg-maps": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/resolve-pkg-maps/-/resolve-pkg-maps-1.0.0.tgz",
      "integrity": "sha512-seS2Tj26TBVOC2NIc2rOe2y2ZO7efxITtLZcGSOnHHNOQ7CkiUBfw0Iw2ck6xkIhPwLhKNLS8BO+hEpngQlqzw==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "url": "https://github.com/privatenumber/resolve-pkg-maps?sponsor=1"
      }
    },
    "node_modules/reusify": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/reusify/-/reusify-1.1.0.tgz",
      "integrity": "sha512-g6QUff04oZpHs0eG5p83rFLhHeV00ug/Yf9nZM6fLeUrPguBTkTQOdpAWWspMh55TZfVQDPaN3NQJfbVRAxdIw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "iojs": ">=1.0.0",
        "node": ">=0.10.0"
      }
    },
    "node_modules/rimraf": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/rimraf/-/rimraf-3.0.2.tgz",
      "integrity": "sha512-JZkJMZkAGFFPP2YqXZXPbMlMBgsxzE8ILs4lMIX/2o0L9UBw9O/Y3o6wFw/i9YLapcUJWwqbi3kdxIPdC62TIA==",
      "deprecated": "Rimraf versions prior to v4 are no longer supported",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "glob": "^7.1.3"
      },
      "bin": {
        "rimraf": "bin.js"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/rimraf/node_modules/glob": {
      "version": "7.2.3",
      "resolved": "https://registry.npmjs.org/glob/-/glob-7.2.3.tgz",
      "integrity": "sha512-nFR0zLpU2YCaRxwoCJvL6UvCH2JFyFVIvwTLsIf21AuHlMskA1hhTdk+LlYJtOlYt9v6dvszD2BGRqBL+iQK9Q==",
      "deprecated": "Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "fs.realpath": "^1.0.0",
        "inflight": "^1.0.4",
        "inherits": "2",
        "minimatch": "^3.1.1",
        "once": "^1.3.0",
        "path-is-absolute": "^1.0.0"
      },
      "engines": {
        "node": "*"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/run-parallel": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/run-parallel/-/run-parallel-1.2.0.tgz",
      "integrity": "sha512-5l4VyZR86LZ/lDxZTR6jqL8AFE2S0IFLMP26AbjsLVADxHdhB/c0GUsH+y39UfCi3dzz8OlQuPmnaJOMoDHQBA==",
      "dev": true,
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/feross"
        },
        {
          "type": "patreon",
          "url": "https://www.patreon.com/feross"
        },
        {
          "type": "consulting",
          "url": "https://feross.org/support"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "queue-microtask": "^1.2.2"
      }
    },
    "node_modules/safe-array-concat": {
      "version": "1.1.4",
      "resolved": "https://registry.npmjs.org/safe-array-concat/-/safe-array-concat-1.1.4.tgz",
      "integrity": "sha512-wtZlHyOje6OZTGqAoaDKxFkgRtkF9CnHAVnCHKfuj200wAgL+bSJhdsCD2l0Qx/2ekEXjPWcyKkfGb5CPboslg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "get-intrinsic": "^1.3.0",
        "has-symbols": "^1.1.0",
        "isarray": "^2.0.5"
      },
      "engines": {
        "node": ">=0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/safe-push-apply": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/safe-push-apply/-/safe-push-apply-1.0.0.tgz",
      "integrity": "sha512-iKE9w/Z7xCzUMIZqdBsp6pEQvwuEebH4vdpjcDWnyzaI6yl6O9FHvVpmGelvEHNsoY6wGblkxR6Zty/h00WiSA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "isarray": "^2.0.5"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/safe-regex-test": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/safe-regex-test/-/safe-regex-test-1.1.0.tgz",
      "integrity": "sha512-x/+Cz4YrimQxQccJf5mKEbIa1NzeCRNI5Ecl/ekmlYaampdNLPalVyIcCZNNH3MvmqBugV5TMYZXv0ljslUlaw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "is-regex": "^1.2.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/scheduler": {
      "version": "0.23.2",
      "resolved": "https://registry.npmjs.org/scheduler/-/scheduler-0.23.2.tgz",
      "integrity": "sha512-UOShsPwz7NrMUqhR6t0hWjFduvOzbtv7toDH1/hIrfRNIDBnnBWd0CwJTGvTpngVlmwGCdP9/Zl/tVrDqcuYzQ==",
      "license": "MIT",
      "dependencies": {
        "loose-envify": "^1.1.0"
      }
    },
    "node_modules/semver": {
      "version": "7.8.6",
      "resolved": "https://registry.npmjs.org/semver/-/semver-7.8.6.tgz",
      "integrity": "sha512-9lpSSU4Mly3mrtruwLs1eLK6+gzbzqeBFwRNjIjE+9LuDpWdYctrQlQ3ej1Ilgi7gknpsTRnPoLP8DpCHqHIJw==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      },
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/set-function-length": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/set-function-length/-/set-function-length-1.2.2.tgz",
      "integrity": "sha512-pgRc4hJ4/sNjWCSS9AmnS40x3bNMDTknHgL5UaMBTMyJnU90EgWh1Rz+MC9eFu4BuN/UwZjKQuY/1v3rM7HMfg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-data-property": "^1.1.4",
        "es-errors": "^1.3.0",
        "function-bind": "^1.1.2",
        "get-intrinsic": "^1.2.4",
        "gopd": "^1.0.1",
        "has-property-descriptors": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/set-function-name": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/set-function-name/-/set-function-name-2.0.2.tgz",
      "integrity": "sha512-7PGFlmtwsEADb0WYyvCMa1t+yke6daIG4Wirafur5kcf+MhUnPms1UeR0CKQdTZD81yESwMHbtn+TR+dMviakQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-data-property": "^1.1.4",
        "es-errors": "^1.3.0",
        "functions-have-names": "^1.2.3",
        "has-property-descriptors": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/set-proto": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/set-proto/-/set-proto-1.0.0.tgz",
      "integrity": "sha512-RJRdvCo6IAnPdsvP/7m6bsQqNnn1FCBX5ZNtFL98MmFF/4xAIJTIg1YbHW5DC2W5SKZanrC6i4HsJqlajw/dZw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "dunder-proto": "^1.0.1",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/shebang-command": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/shebang-command/-/shebang-command-2.0.0.tgz",
      "integrity": "sha512-kHxr2zZpYtdmrN1qDjrrX/Z1rR1kG8Dx+gkpK1G4eXmvXswmcE1hTWBWYUzlraYw1/yZp6YuDY77YtvbN0dmDA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "shebang-regex": "^3.0.0"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/shebang-regex": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/shebang-regex/-/shebang-regex-3.0.0.tgz",
      "integrity": "sha512-7++dFhtcx3353uBaq8DDR4NuxBetBzC7ZQOhmTQInHEd6bSrXdiEyzCvG07Z44UYdLShWUyXt5M/yhz8ekcb1A==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/side-channel": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/side-channel/-/side-channel-1.1.1.tgz",
      "integrity": "sha512-6x6dK6zJdpTzF4sQeNYxwtvBzf6Eg4GtlesS94HOvTudUeyK2WXAaIfmDgsyslYrRBeFIlsi54AYsFGUuhmvrQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "object-inspect": "^1.13.4",
        "side-channel-list": "^1.0.1",
        "side-channel-map": "^1.0.1",
        "side-channel-weakmap": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-list": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/side-channel-list/-/side-channel-list-1.0.1.tgz",
      "integrity": "sha512-mjn/0bi/oUURjc5Xl7IaWi/OJJJumuoJFQJfDDyO46+hBWsfaVM65TBHq2eoZBhzl9EchxOijpkbRC8SVBQU0w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "object-inspect": "^1.13.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-map": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/side-channel-map/-/side-channel-map-1.0.1.tgz",
      "integrity": "sha512-VCjCNfgMsby3tTdo02nbjtM/ewra6jPHmpThenkTYh8pG9ucZ/1P8So4u4FGBek/BjpOVsDCMoLA/iuBKIFXRA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.5",
        "object-inspect": "^1.13.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-weakmap": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/side-channel-weakmap/-/side-channel-weakmap-1.0.2.tgz",
      "integrity": "sha512-WPS/HvHQTYnHisLo9McqBHOJk2FkHO/tlpvldyrnem4aeQp4hai3gythswg6p01oSoTl58rcpiFAjF2br2Ak2A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.5",
        "object-inspect": "^1.13.3",
        "side-channel-map": "^1.0.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/signal-exit": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/signal-exit/-/signal-exit-4.1.0.tgz",
      "integrity": "sha512-bzyZ1e88w9O1iNJbKnOlvYTrWPDl46O1bG0D3XInv+9tkPrxrN8jUUTiFlDkkmKWgn1M6CfIA13SuGqOa9Korw==",
      "dev": true,
      "license": "ISC",
      "engines": {
        "node": ">=14"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/source-map-js": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/source-map-js/-/source-map-js-1.3.0.tgz",
      "integrity": "sha512-pdUVfIWcK0kCgK831ibqkZDcL7I9zljjOu0TQFnA+fiQ6y1CYqYB7RkTOHHO45FGMg5P/Mvk/+4ToQ7gAYAL5Q==",
      "license": "BSD-3-Clause",
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/stable-hash": {
      "version": "0.0.5",
      "resolved": "https://registry.npmjs.org/stable-hash/-/stable-hash-0.0.5.tgz",
      "integrity": "sha512-+L3ccpzibovGXFK+Ap/f8LOS0ahMrHTf3xu7mMLSpEGU0EO9ucaysSylKo9eRDFNhWve/y275iPmIZ4z39a9iA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/stop-iteration-iterator": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/stop-iteration-iterator/-/stop-iteration-iterator-1.1.0.tgz",
      "integrity": "sha512-eLoXW/DHyl62zxY4SCaIgnRhuMr6ri4juEYARS8E6sCEqzKpOiE521Ucofdx+KnDZl5xmvGYaaKCk5FEOxJCoQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "internal-slot": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/streamsearch": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/streamsearch/-/streamsearch-1.1.0.tgz",
      "integrity": "sha512-Mcc5wHehp9aXz1ax6bZUyY5afg9u2rv5cqQI3mRrYkGC8rW2hM02jWuwjtL++LS5qinSyhj2QfLyNsuc+VsExg==",
      "engines": {
        "node": ">=10.0.0"
      }
    },
    "node_modules/string-width": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/string-width/-/string-width-5.1.2.tgz",
      "integrity": "sha512-HnLOCR3vjcY8beoNLtcjZ5/nxn2afmME6lhrDrebokqMap+XbeW8n9TXpPDOqdGK5qcI3oT0GKTW6wC7EMiVqA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "eastasianwidth": "^0.2.0",
        "emoji-regex": "^9.2.2",
        "strip-ansi": "^7.0.1"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/string-width-cjs": {
      "name": "string-width",
      "version": "4.2.3",
      "resolved": "https://registry.npmjs.org/string-width/-/string-width-4.2.3.tgz",
      "integrity": "sha512-wKyQRQpjJ0sIp62ErSZdGsjMJWsap5oRNihHhu6G7JVO/9jIB6UyevL+tXuOqrng8j/cxKTWyWUwvSTriiZz/g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "emoji-regex": "^8.0.0",
        "is-fullwidth-code-point": "^3.0.0",
        "strip-ansi": "^6.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/string-width-cjs/node_modules/emoji-regex": {
      "version": "8.0.0",
      "resolved": "https://registry.npmjs.org/emoji-regex/-/emoji-regex-8.0.0.tgz",
      "integrity": "sha512-MSjYzcWNOA0ewAHpz0MxpYFvwg6yjy1NG3xteoqz644VCo/RPgnr1/GGt+ic3iJTzQ8Eu3TdM14SawnVUmGE6A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/string-width/node_modules/ansi-regex": {
      "version": "6.6.0",
      "resolved": "https://registry.npmjs.org/ansi-regex/-/ansi-regex-6.6.0.tgz",
      "integrity": "sha512-XZ5apbzreCbXSKwPjJstu8R0zOi247w3XYwWxtwBXgpZrCyc1Ka7p9/xY0A9/diMewmHbEKz+FIraWaEWjlN5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-regex?sponsor=1"
      }
    },
    "node_modules/string-width/node_modules/strip-ansi": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-7.2.0.tgz",
      "integrity": "sha512-yDPMNjp4WyfYBkHnjIRLfca1i6KMyGCtsVgoKe/z1+6vukgaENdgGBZt+ZmKPc4gavvEZ5OgHfHdrazhgNyG7w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^6.2.2"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/strip-ansi?sponsor=1"
      }
    },
    "node_modules/string.prototype.includes": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/string.prototype.includes/-/string.prototype.includes-2.0.1.tgz",
      "integrity": "sha512-o7+c9bW6zpAdJHTtujeePODAhkuicdAryFsfVKwA+wGw89wJ4GTY484WTucM9hLtDEOpOvI+aHnzqnC5lHp4Rg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.23.3"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/string.prototype.matchall": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/string.prototype.matchall/-/string.prototype.matchall-4.1.0.tgz",
      "integrity": "sha512-tHNHTxInrYLCga9O9YGxWA3G9/nnzQw8UGAyqGx3Ar1pSTTzIuM4woFSq4SowkXCjJIwq5sIiQvEfRI9tCH1qQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.24.2",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.2",
        "get-intrinsic": "^1.3.0",
        "gopd": "^1.2.0",
        "has-symbols": "^1.1.0",
        "internal-slot": "^1.1.0",
        "regexp.prototype.flags": "^1.5.4",
        "set-function-name": "^2.0.2",
        "side-channel": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/string.prototype.repeat": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/string.prototype.repeat/-/string.prototype.repeat-1.0.0.tgz",
      "integrity": "sha512-0u/TldDbKD8bFCQ/4f5+mNRrXwZ8hg2w7ZR8wa16e8z9XpePWl3eGEcUD0OXpEH/VJH/2G3gjUtR3ZOiBe2S/w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "define-properties": "^1.1.3",
        "es-abstract": "^1.17.5"
      }
    },
    "node_modules/string.prototype.trim": {
      "version": "1.2.11",
      "resolved": "https://registry.npmjs.org/string.prototype.trim/-/string.prototype.trim-1.2.11.tgz",
      "integrity": "sha512-PwvK7BU+CMTJGYQCTZb5RWXIML92lftJLhQz1tBzgKiqGxJaMlBAa48POXaNAC2s4y8jr3EFqrkF9+44neS46w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "define-data-property": "^1.1.4",
        "define-properties": "^1.2.1",
        "es-abstract": "^1.24.2",
        "es-object-atoms": "^1.1.2",
        "has-property-descriptors": "^1.0.2",
        "safe-regex-test": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/string.prototype.trimend": {
      "version": "1.0.10",
      "resolved": "https://registry.npmjs.org/string.prototype.trimend/-/string.prototype.trimend-1.0.10.tgz",
      "integrity": "sha512-2+3aDAOmPTmuFwjDnmJG2ctEkQKVki7vOSqaxkv42Mowj1V6PnvuwFCRrR5lChUux1TBskPjfkeTOhqczDMxTw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "define-properties": "^1.2.1",
        "es-object-atoms": "^1.1.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/string.prototype.trimstart": {
      "version": "1.0.8",
      "resolved": "https://registry.npmjs.org/string.prototype.trimstart/-/string.prototype.trimstart-1.0.8.tgz",
      "integrity": "sha512-UXSH262CSZY1tfu3G3Secr6uGLCFVPMhIqHjlgCUtCCcgihYc/xKs9djMTMUOb2j1mVSeU8EU6NWc/iQKU6Gfg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.7",
        "define-properties": "^1.2.1",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/strip-ansi": {
      "version": "6.0.1",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-6.0.1.tgz",
      "integrity": "sha512-Y38VPSHcqkFrCpFnQ9vuSXmquuv5oXOKpGeT6aGrr3o3Gc9AlVa6JBfUSOCnbxGGZF+/0ooI7KrPuUSztUdU5A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^5.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/strip-ansi-cjs": {
      "name": "strip-ansi",
      "version": "6.0.1",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-6.0.1.tgz",
      "integrity": "sha512-Y38VPSHcqkFrCpFnQ9vuSXmquuv5oXOKpGeT6aGrr3o3Gc9AlVa6JBfUSOCnbxGGZF+/0ooI7KrPuUSztUdU5A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^5.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/strip-bom": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/strip-bom/-/strip-bom-3.0.0.tgz",
      "integrity": "sha512-vavAMRXOgBVNF6nyEEmL3DBK19iRpDcoIwW+swQ+CbGiu7lju6t+JklA1MHweoWtadgt4ISVUsXLyDq34ddcwA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/strip-json-comments": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/strip-json-comments/-/strip-json-comments-3.1.1.tgz",
      "integrity": "sha512-6fPc+R4ihwqP6N/aIv2f1gMH8lOVtWQHoqC4yK6oSDVVocumAsfCqjkXnqiYMhmMwS/mEHLp7Vehlt3ql6lEig==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/styled-jsx": {
      "version": "5.1.1",
      "resolved": "https://registry.npmjs.org/styled-jsx/-/styled-jsx-5.1.1.tgz",
      "integrity": "sha512-pW7uC1l4mBZ8ugbiZrcIsiIvVx1UmTfw7UkC3Um2tmfUq9Bhk8IiyEIPl6F8agHgjzku6j0xQEZbfA5uSgSaCw==",
      "license": "MIT",
      "dependencies": {
        "client-only": "0.0.1"
      },
      "engines": {
        "node": ">= 12.0.0"
      },
      "peerDependencies": {
        "react": ">= 16.8.0 || 17.x.x || ^18.0.0-0"
      },
      "peerDependenciesMeta": {
        "@babel/core": {
          "optional": true
        },
        "babel-plugin-macros": {
          "optional": true
        }
      }
    },
    "node_modules/sucrase": {
      "version": "3.35.1",
      "resolved": "https://registry.npmjs.org/sucrase/-/sucrase-3.35.1.tgz",
      "integrity": "sha512-DhuTmvZWux4H1UOnWMB3sk0sbaCVOoQZjv8u1rDoTV0HTdGem9hkAZtl4JZy8P2z4Bg0nT+YMeOFyVr4zcG5Tw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/gen-mapping": "^0.3.2",
        "commander": "^4.0.0",
        "lines-and-columns": "^1.1.6",
        "mz": "^2.7.0",
        "pirates": "^4.0.1",
        "tinyglobby": "^0.2.11",
        "ts-interface-checker": "^0.1.9"
      },
      "bin": {
        "sucrase": "bin/sucrase",
        "sucrase-node": "bin/sucrase-node"
      },
      "engines": {
        "node": ">=16 || 14 >=14.17"
      }
    },
    "node_modules/supports-color": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/supports-color/-/supports-color-7.2.0.tgz",
      "integrity": "sha512-qpCAvRl9stuOHveKsn7HncJRvv501qIacKzQlO/+Lwxc9+0q2wLyv4Dfvt80/DPn2pqOBsJdDiogXGR9+OvwRw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "has-flag": "^4.0.0"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/supports-preserve-symlinks-flag": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/supports-preserve-symlinks-flag/-/supports-preserve-symlinks-flag-1.0.0.tgz",
      "integrity": "sha512-ot0WnXS9fgdkgIcePe6RHNk1WA8+muPa6cSjeR3V8K27q9BB1rTE3R1p7Hv0z1ZyAc8s6Vvv8DIyWf681MAt0w==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/tailwindcss": {
      "version": "3.4.19",
      "resolved": "https://registry.npmjs.org/tailwindcss/-/tailwindcss-3.4.19.tgz",
      "integrity": "sha512-3ofp+LL8E+pK/JuPLPggVAIaEuhvIz4qNcf3nA1Xn2o/7fb7s/TYpHhwGDv1ZU3PkBluUVaF8PyCHcm48cKLWQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@alloc/quick-lru": "^5.2.0",
        "arg": "^5.0.2",
        "chokidar": "^3.6.0",
        "didyoumean": "^1.2.2",
        "dlv": "^1.1.3",
        "fast-glob": "^3.3.2",
        "glob-parent": "^6.0.2",
        "is-glob": "^4.0.3",
        "jiti": "^1.21.7",
        "lilconfig": "^3.1.3",
        "micromatch": "^4.0.8",
        "normalize-path": "^3.0.0",
        "object-hash": "^3.0.0",
        "picocolors": "^1.1.1",
        "postcss": "^8.4.47",
        "postcss-import": "^15.1.0",
        "postcss-js": "^4.0.1",
        "postcss-load-config": "^4.0.2 || ^5.0 || ^6.0",
        "postcss-nested": "^6.2.0",
        "postcss-selector-parser": "^6.1.2",
        "resolve": "^1.22.8",
        "sucrase": "^3.35.0"
      },
      "bin": {
        "tailwind": "lib/cli.js",
        "tailwindcss": "lib/cli.js"
      },
      "engines": {
        "node": ">=14.0.0"
      }
    },
    "node_modules/tailwindcss/node_modules/resolve": {
      "version": "1.22.14",
      "resolved": "https://registry.npmjs.org/resolve/-/resolve-1.22.14.tgz",
      "integrity": "sha512-1ZjYvR9sbkiwC5+9QHetqW5HmA2pHRMaoupD01t2HlYnV/vydC2zPwLixhsMieSWVZt0JJRg5LVIk0Ow1D/TrA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "is-core-module": "^2.18.0",
        "path-parse": "^1.0.7",
        "supports-preserve-symlinks-flag": "^1.0.0"
      },
      "bin": {
        "resolve": "bin/resolve"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/text-table": {
      "version": "0.2.0",
      "resolved": "https://registry.npmjs.org/text-table/-/text-table-0.2.0.tgz",
      "integrity": "sha512-N+8UisAXDGk8PFXP4HAzVR9nbfmVJ3zYLAWiTIoqC5v5isinhr+r5uaO8+7r3BMfuNIufIsA7RdpVgacC2cSpw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/thenify": {
      "version": "3.3.1",
      "resolved": "https://registry.npmjs.org/thenify/-/thenify-3.3.1.tgz",
      "integrity": "sha512-RVZSIV5IG10Hk3enotrhvz0T9em6cyHBLkH/YAZuKqd8hRkKhSfCGIcP2KUY0EPxndzANBmNllzWPwak+bheSw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "any-promise": "^1.0.0"
      }
    },
    "node_modules/thenify-all": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/thenify-all/-/thenify-all-1.6.0.tgz",
      "integrity": "sha512-RNxQH/qI8/t3thXJDwcstUO4zeqo64+Uy/+sNVRBx4Xn2OX+OZ9oP+iJnNFqplFra2ZUVeKCSa2oVWi3T4uVmA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "thenify": ">= 3.1.0 < 4"
      },
      "engines": {
        "node": ">=0.8"
      }
    },
    "node_modules/tiny-invariant": {
      "version": "1.3.3",
      "resolved": "https://registry.npmjs.org/tiny-invariant/-/tiny-invariant-1.3.3.tgz",
      "integrity": "sha512-+FbBPE1o9QAYvviau/qC5SE3caw21q3xkvWKBtja5vgqOWIHHJ3ioaq1VPfn/Szqctz2bU/oYeKd9/z5BL+PVg==",
      "license": "MIT"
    },
    "node_modules/tinyglobby": {
      "version": "0.2.17",
      "resolved": "https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz",
      "integrity": "sha512-wXR/dYpcqKmfWpEdZjiKJOwCNFndD0DMnrW/cYjVGttEkBfVgcLFHoNrlj47mjOVic9yyNu65alsgF4NQyTa2g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fdir": "^6.5.0",
        "picomatch": "^4.0.4"
      },
      "engines": {
        "node": ">=12.0.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/SuperchupuDev"
      }
    },
    "node_modules/tinyglobby/node_modules/fdir": {
      "version": "6.5.0",
      "resolved": "https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz",
      "integrity": "sha512-tIbYtZbucOs0BRGqPJkshJUYdL+SDH7dVM8gjy+ERp3WAUjLEFJE+02kanyHtwjWOnwrKYBiwAmM0p4kLJAnXg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12.0.0"
      },
      "peerDependencies": {
        "picomatch": "^3 || ^4"
      },
      "peerDependenciesMeta": {
        "picomatch": {
          "optional": true
        }
      }
    },
    "node_modules/tinyglobby/node_modules/picomatch": {
      "version": "4.0.7",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
      "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/to-regex-range": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/to-regex-range/-/to-regex-range-5.0.1.tgz",
      "integrity": "sha512-65P7iz6X5yEr1cwcgvQxbbIw7Uk3gOy5dIdtZ4rDveLqhrdJP+Li/Hx6tyK0NEb+2GCyneCMJiGqrADCSNk8sQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-number": "^7.0.0"
      },
      "engines": {
        "node": ">=8.0"
      }
    },
    "node_modules/ts-api-utils": {
      "version": "2.5.0",
      "resolved": "https://registry.npmjs.org/ts-api-utils/-/ts-api-utils-2.5.0.tgz",
      "integrity": "sha512-OJ/ibxhPlqrMM0UiNHJ/0CKQkoKF243/AEmplt3qpRgkW8VG7IfOS41h7V8TjITqdByHzrjcS/2si+y4lIh8NA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18.12"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4"
      }
    },
    "node_modules/ts-interface-checker": {
      "version": "0.1.13",
      "resolved": "https://registry.npmjs.org/ts-interface-checker/-/ts-interface-checker-0.1.13.tgz",
      "integrity": "sha512-Y/arvbn+rrz3JCKl9C4kVNfTfSm2/mEp5FSz5EsZSANGPSlQrpRI5M4PKF+mJnE52jOO90PnPSc3Ur3bTQw0gA==",
      "dev": true,
      "license": "Apache-2.0"
    },
    "node_modules/tsconfig-paths": {
      "version": "3.15.0",
      "resolved": "https://registry.npmjs.org/tsconfig-paths/-/tsconfig-paths-3.15.0.tgz",
      "integrity": "sha512-2Ac2RgzDe/cn48GvOe3M+o82pEFewD3UPbyoUHHdKasHwJKjds4fLXWf/Ux5kATBKN20oaFGu+jbElp1pos0mg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@types/json5": "^0.0.29",
        "json5": "^1.0.2",
        "minimist": "^1.2.6",
        "strip-bom": "^3.0.0"
      }
    },
    "node_modules/tslib": {
      "version": "2.9.1",
      "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.9.1.tgz",
      "integrity": "sha512-a4Ux9VKuIMHsOS7ENbEq6hK2ZGYIT27Rtl0E4eD9KqwxhKiQeMZE/9xb3IdYwWaSOyIBQLExhQgXDTYoiCxnWA==",
      "license": "0BSD"
    },
    "node_modules/type-check": {
      "version": "0.4.0",
      "resolved": "https://registry.npmjs.org/type-check/-/type-check-0.4.0.tgz",
      "integrity": "sha512-XleUoc9uwGXqjWwXaUTZAmzMcFZ5858QA2vvx1Ur5xIcixXIP+8LnFDgRplU30us6teqdlskFfu+ae4K79Ooew==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "prelude-ls": "^1.2.1"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/type-fest": {
      "version": "0.20.2",
      "resolved": "https://registry.npmjs.org/type-fest/-/type-fest-0.20.2.tgz",
      "integrity": "sha512-Ne+eE4r0/iWnpAxD852z3A+N0Bt5RN//NjJwRd2VFHEmrywxf5vsZlh4R6lixl6B+wz/8d+maTSAkN1FIkI3LQ==",
      "dev": true,
      "license": "(MIT OR CC0-1.0)",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/typed-array-buffer": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/typed-array-buffer/-/typed-array-buffer-1.0.3.tgz",
      "integrity": "sha512-nAYYwfY3qnzX30IkA6AQZjVbtK6duGontcQm1WSG1MD94YLqK0515GNApXkoxKOWMusVssAHWLh9SeaoefYFGw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "es-errors": "^1.3.0",
        "is-typed-array": "^1.1.14"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/typed-array-byte-length": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/typed-array-byte-length/-/typed-array-byte-length-1.0.3.tgz",
      "integrity": "sha512-BaXgOuIxz8n8pIq3e7Atg/7s+DpiYrxn4vdot3w9KbnBhcRQq6o3xemQdIfynqSeXeDrF32x+WvfzmOjPiY9lg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.8",
        "for-each": "^0.3.3",
        "gopd": "^1.2.0",
        "has-proto": "^1.2.0",
        "is-typed-array": "^1.1.14"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/typed-array-byte-offset": {
      "version": "1.0.5",
      "resolved": "https://registry.npmjs.org/typed-array-byte-offset/-/typed-array-byte-offset-1.0.5.tgz",
      "integrity": "sha512-0FHJvLPqZ7KJzp17O13jfsAjsqazgrxBu2zEK95PmUz8lv2+GjRuxUInCr2Rk9Dms3ihN21zJ929ZO43yJ95QQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "available-typed-arrays": "^1.0.7",
        "call-bind": "^1.0.9",
        "for-each": "^0.3.5",
        "gopd": "^1.2.0",
        "is-typed-array": "^1.1.15",
        "reflect.getprototypeof": "^1.0.10"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/typed-array-length": {
      "version": "1.0.8",
      "resolved": "https://registry.npmjs.org/typed-array-length/-/typed-array-length-1.0.8.tgz",
      "integrity": "sha512-phPGCwqr2+Qo0fwniCE8e4pKnGu/yFb5nD5Y8bf0EEeiI5GklnACYA9GFy/DrAeRrKHXvHn+1SUsOWgJp6RO+g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bind": "^1.0.9",
        "for-each": "^0.3.5",
        "gopd": "^1.2.0",
        "is-typed-array": "^1.1.15",
        "possible-typed-array-names": "^1.1.0",
        "reflect.getprototypeof": "^1.0.10"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/typescript": {
      "version": "5.9.3",
      "resolved": "https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz",
      "integrity": "sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==",
      "dev": true,
      "license": "Apache-2.0",
      "bin": {
        "tsc": "bin/tsc",
        "tsserver": "bin/tsserver"
      },
      "engines": {
        "node": ">=14.17"
      }
    },
    "node_modules/unbox-primitive": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/unbox-primitive/-/unbox-primitive-1.1.0.tgz",
      "integrity": "sha512-nWJ91DjeOkej/TA8pXQ3myruKpKEYgqvpw9lz4OPHj/NWFNluYrjbz9j01CJ8yKQd2g4jFoOkINCTW2I5LEEyw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.3",
        "has-bigints": "^1.0.2",
        "has-symbols": "^1.1.0",
        "which-boxed-primitive": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/undici-types": {
      "version": "6.21.0",
      "resolved": "https://registry.npmjs.org/undici-types/-/undici-types-6.21.0.tgz",
      "integrity": "sha512-iwDZqg0QAGrg9Rav5H4n0M64c3mkR59cJ6wQp+7C4nI0gsmExaedaYLNO44eT4AtBBwjbTiGPMlt2Md0T9H9JQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/unrs-resolver": {
      "version": "1.13.0",
      "resolved": "https://registry.npmjs.org/unrs-resolver/-/unrs-resolver-1.13.0.tgz",
      "integrity": "sha512-mcPQo9Vm6kXd84d/WqMiYBi2CcA57QHBX/ev5PoUEb8b2oQzUvJ6xYsfseQblnCncgnVmCZGWiFwK7KkS5JZJA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "napi-postinstall": "^0.3.7"
      },
      "funding": {
        "url": "https://opencollective.com/unrs-resolver"
      },
      "optionalDependencies": {
        "@unrs/resolver-binding-android-arm-eabi": "1.13.0",
        "@unrs/resolver-binding-android-arm64": "1.13.0",
        "@unrs/resolver-binding-darwin-arm64": "1.13.0",
        "@unrs/resolver-binding-darwin-x64": "1.13.0",
        "@unrs/resolver-binding-freebsd-x64": "1.13.0",
        "@unrs/resolver-binding-linux-arm-gnueabihf": "1.13.0",
        "@unrs/resolver-binding-linux-arm-musleabihf": "1.13.0",
        "@unrs/resolver-binding-linux-arm64-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-arm64-musl": "1.13.0",
        "@unrs/resolver-binding-linux-loong64-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-loong64-musl": "1.13.0",
        "@unrs/resolver-binding-linux-ppc64-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-riscv64-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-riscv64-musl": "1.13.0",
        "@unrs/resolver-binding-linux-s390x-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-x64-gnu": "1.13.0",
        "@unrs/resolver-binding-linux-x64-musl": "1.13.0",
        "@unrs/resolver-binding-openharmony-arm64": "1.13.0",
        "@unrs/resolver-binding-win32-arm64-msvc": "1.13.0",
        "@unrs/resolver-binding-win32-ia32-msvc": "1.13.0",
        "@unrs/resolver-binding-win32-x64-msvc": "1.13.0"
      }
    },
    "node_modules/update-browserslist-db": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/update-browserslist-db/-/update-browserslist-db-1.4.0.tgz",
      "integrity": "sha512-WPJuOnjI9FWDct4fB+ej4Mz8opLaw5CDcZ2t44tFZ0vIQVYWzBhWR3mkixuUj/A7+vY4V9+ApOZ2YYLwdgq46w==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/browserslist"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/browserslist"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "escalade": "^3.2.0",
        "picocolors": "^1.1.1"
      },
      "bin": {
        "update-browserslist-db": "cli.js"
      },
      "peerDependencies": {
        "browserslist": ">= 4.21.0"
      }
    },
    "node_modules/uri-js": {
      "version": "4.4.1",
      "resolved": "https://registry.npmjs.org/uri-js/-/uri-js-4.4.1.tgz",
      "integrity": "sha512-7rKUyy33Q1yc98pQ1DAmLtwX109F7TIfWlW1Ydo8Wl1ii1SeHieeh0HHfPeL2fMXK6z0s8ecKs9frCuLJvndBg==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "punycode": "^2.1.0"
      }
    },
    "node_modules/util-deprecate": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/util-deprecate/-/util-deprecate-1.0.2.tgz",
      "integrity": "sha512-EPD5q1uXyFxJpCrLnCc1nHnq3gOa6DZBocAIiI2TaSCA7VCJ1UJDMagCzIkXNsUYfD1daK//LTEQ8xiIbrHtcw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/victory-vendor": {
      "version": "36.9.2",
      "resolved": "https://registry.npmjs.org/victory-vendor/-/victory-vendor-36.9.2.tgz",
      "integrity": "sha512-PnpQQMuxlwYdocC8fIJqVXvkeViHYzotI+NJrCuav0ZYFoq912ZHBk3mCeuj+5/VpodOjPe1z0Fk2ihgzlXqjQ==",
      "license": "MIT AND ISC",
      "dependencies": {
        "@types/d3-array": "^3.0.3",
        "@types/d3-ease": "^3.0.0",
        "@types/d3-interpolate": "^3.0.1",
        "@types/d3-scale": "^4.0.2",
        "@types/d3-shape": "^3.1.0",
        "@types/d3-time": "^3.0.0",
        "@types/d3-timer": "^3.0.0",
        "d3-array": "^3.1.6",
        "d3-ease": "^3.0.1",
        "d3-interpolate": "^3.0.1",
        "d3-scale": "^4.0.2",
        "d3-shape": "^3.1.0",
        "d3-time": "^3.0.0",
        "d3-timer": "^3.0.1"
      }
    },
    "node_modules/which": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/which/-/which-2.0.2.tgz",
      "integrity": "sha512-BLI3Tl1TW3Pvl70l3yq3Y64i+awpwXqsGBYWkkqMtnbXgrMD+yj7rhW0kuEDxzJaYXGjEW5ogapKNMEKNMjibA==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "isexe": "^2.0.0"
      },
      "bin": {
        "node-which": "bin/node-which"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/which-boxed-primitive": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/which-boxed-primitive/-/which-boxed-primitive-1.1.1.tgz",
      "integrity": "sha512-TbX3mj8n0odCBFVlY8AxkqcHASw3L60jIuF8jFP78az3C2YhmGvqbHBpAjTRH2/xqYunrJ9g1jSyjCjpoWzIAA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-bigint": "^1.1.0",
        "is-boolean-object": "^1.2.1",
        "is-number-object": "^1.1.1",
        "is-string": "^1.1.1",
        "is-symbol": "^1.1.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/which-builtin-type": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/which-builtin-type/-/which-builtin-type-1.2.1.tgz",
      "integrity": "sha512-6iBczoX+kDQ7a3+YJBnh3T+KZRxM/iYNPXicqk66/Qfm1b93iu+yOImkg0zHbj5LNOcNv1TEADiZ0xa34B4q6Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "function.prototype.name": "^1.1.6",
        "has-tostringtag": "^1.0.2",
        "is-async-function": "^2.0.0",
        "is-date-object": "^1.1.0",
        "is-finalizationregistry": "^1.1.0",
        "is-generator-function": "^1.0.10",
        "is-regex": "^1.2.1",
        "is-weakref": "^1.0.2",
        "isarray": "^2.0.5",
        "which-boxed-primitive": "^1.1.0",
        "which-collection": "^1.0.2",
        "which-typed-array": "^1.1.16"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/which-collection": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/which-collection/-/which-collection-1.0.2.tgz",
      "integrity": "sha512-K4jVyjnBdgvc86Y6BkaLZEN933SwYOuBFkdmBu9ZfkcAbdVbpITnDmjvZ/aQjRXQrv5EPkTnD1s39GiiqbngCw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-map": "^2.0.3",
        "is-set": "^2.0.3",
        "is-weakmap": "^2.0.2",
        "is-weakset": "^2.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/which-typed-array": {
      "version": "1.1.24",
      "resolved": "https://registry.npmjs.org/which-typed-array/-/which-typed-array-1.1.24.tgz",
      "integrity": "sha512-wk4Mf4pR5mRP7eYuuTBCIQ9d0ud2Fv2jRLQpfgnRjbOxAFHmjKFValgTpitVKzJJS8ajnYQV2Du1SZ8j6b/EUQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "available-typed-arrays": "^1.0.7",
        "call-bind": "^1.0.9",
        "call-bound": "^1.0.4",
        "for-each": "^0.3.5",
        "get-proto": "^1.0.1",
        "gopd": "^1.2.0",
        "has-tostringtag": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/word-wrap": {
      "version": "1.2.5",
      "resolved": "https://registry.npmjs.org/word-wrap/-/word-wrap-1.2.5.tgz",
      "integrity": "sha512-BN22B5eaMMI9UMtjrGd5g5eCYPpCPDUy0FJXbYsaT5zYxjFOckS53SQDE3pWkVoWpHXVb3BrYcEN4Twa55B5cA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/wrap-ansi": {
      "version": "8.1.0",
      "resolved": "https://registry.npmjs.org/wrap-ansi/-/wrap-ansi-8.1.0.tgz",
      "integrity": "sha512-si7QWI6zUMq56bESFvagtmzMdGOtoxfR+Sez11Mobfc7tm+VkUckk9bW2UeffTGVUbOksxmSw0AA2gs8g71NCQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-styles": "^6.1.0",
        "string-width": "^5.0.1",
        "strip-ansi": "^7.0.1"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/wrap-ansi?sponsor=1"
      }
    },
    "node_modules/wrap-ansi-cjs": {
      "name": "wrap-ansi",
      "version": "7.0.0",
      "resolved": "https://registry.npmjs.org/wrap-ansi/-/wrap-ansi-7.0.0.tgz",
      "integrity": "sha512-YVGIj2kamLSTxw6NsZjoBxfSwsn0ycdesmc4p+Q21c5zPuZ1pl+NfxVdxPtdHvmNVOQ6XSYG4AUtyt/Fi7D16Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-styles": "^4.0.0",
        "string-width": "^4.1.0",
        "strip-ansi": "^6.0.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/chalk/wrap-ansi?sponsor=1"
      }
    },
    "node_modules/wrap-ansi-cjs/node_modules/emoji-regex": {
      "version": "8.0.0",
      "resolved": "https://registry.npmjs.org/emoji-regex/-/emoji-regex-8.0.0.tgz",
      "integrity": "sha512-MSjYzcWNOA0ewAHpz0MxpYFvwg6yjy1NG3xteoqz644VCo/RPgnr1/GGt+ic3iJTzQ8Eu3TdM14SawnVUmGE6A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/wrap-ansi-cjs/node_modules/string-width": {
      "version": "4.2.3",
      "resolved": "https://registry.npmjs.org/string-width/-/string-width-4.2.3.tgz",
      "integrity": "sha512-wKyQRQpjJ0sIp62ErSZdGsjMJWsap5oRNihHhu6G7JVO/9jIB6UyevL+tXuOqrng8j/cxKTWyWUwvSTriiZz/g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "emoji-regex": "^8.0.0",
        "is-fullwidth-code-point": "^3.0.0",
        "strip-ansi": "^6.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/wrap-ansi/node_modules/ansi-regex": {
      "version": "6.6.0",
      "resolved": "https://registry.npmjs.org/ansi-regex/-/ansi-regex-6.6.0.tgz",
      "integrity": "sha512-XZ5apbzreCbXSKwPjJstu8R0zOi247w3XYwWxtwBXgpZrCyc1Ka7p9/xY0A9/diMewmHbEKz+FIraWaEWjlN5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-regex?sponsor=1"
      }
    },
    "node_modules/wrap-ansi/node_modules/ansi-styles": {
      "version": "6.2.3",
      "resolved": "https://registry.npmjs.org/ansi-styles/-/ansi-styles-6.2.3.tgz",
      "integrity": "sha512-4Dj6M28JB+oAH8kFkTLUo+a2jwOFkuqb3yucU0CANcRRUbxS0cP0nZYCGjcc3BNXwRIsUVmDGgzawme7zvJHvg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-styles?sponsor=1"
      }
    },
    "node_modules/wrap-ansi/node_modules/strip-ansi": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-7.2.0.tgz",
      "integrity": "sha512-yDPMNjp4WyfYBkHnjIRLfca1i6KMyGCtsVgoKe/z1+6vukgaENdgGBZt+ZmKPc4gavvEZ5OgHfHdrazhgNyG7w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^6.2.2"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/strip-ansi?sponsor=1"
      }
    },
    "node_modules/wrappy": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/wrappy/-/wrappy-1.0.2.tgz",
      "integrity": "sha512-l4Sp/DRseor9wL6EvV2+TuQn63dMkPjZ/sp9XkghTEbV9KlPS1xUsZ3u7/IQO4wxtcFB4bgpQPRcR3QCvezPcQ==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/yocto-queue": {
      "version": "0.1.0",
      "resolved": "https://registry.npmjs.org/yocto-queue/-/yocto-queue-0.1.0.tgz",
      "integrity": "sha512-rVksvsnNCdJ/ohGc6xgPwyN8eheCxsiLM8mxuE/t/mOVqJewPuO1miLpTHQiRgTKCLexL4MeAFVagts7HmNZ2Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/zod": {
      "version": "4.6.7",
      "resolved": "https://registry.npmjs.org/zod/-/zod-4.6.7.tgz",
      "integrity": "sha512-g8W2D2kU6a8untc053fX1uVBKzM7yqAxW/3zwk83+6RyF2+SKOuV+c0wBDhUwzV1PaGapmZH+rmcUzPf+3CGwg==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/colinhacks"
      }
    }
  }
}

```


## `types/db.ts`

```ts
// Shared row types matching the future Supabase/Postgres tables.
// Service functions in /lib/api return these shapes; pages never touch the
// mock store directly.

import { Role } from "@/lib/types";

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  avatar_initials: string;
  avatar_color: string;
  city: string;
  joined_at: string;
};

export type CourseRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  tag: string;
  description: string;
  duration_label: string;
  modules_count: number;
  projects_count: number;
  fee_pkr: number;
  instalments_count: number;
  next_batch_date: string;
  seats_left: number;
  status: "Published" | "Draft";
  instructor_id: string;
  thumbnail_url?: string;
  created_by?: string;
};

export type BatchRow = {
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
};

export type EnrollmentRow = {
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
};

export type ModuleRow = {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
};

export type LessonRow = {
  id: string;
  module_id: string;
  course_id: string;
  lesson_number: number;
  title: string;
  type: "Video" | "Notes" | "Code";
  duration: string;
  order_index: number;
  video_source: "file" | "url" | "none";
  video_url: string;
  overview: string;
  due_label?: string;
  status: "Draft" | "Published";
};

export type LessonResourceRow = {
  id: string;
  lesson_id: string;
  label: string;
  file_type: string;
  size: string;
  url?: string;
};

export type LessonProgressRow = {
  id: string;
  student_id: string;
  lesson_id: string;
  status: "completed" | "in_progress" | "upcoming";
  completed_at?: string;
};

export type AttendanceStatus = "present" | "absent" | "late";

export type AttendanceSessionRow = {
  id: string;
  batch_id: string;
  student_id: string;
  session_date: string;
  status: AttendanceStatus;
};

export type FeePlanRow = {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  plan: "full" | "installment" | "pending";
  total_pkr: number;
  instalments_count: number;
};

export type PaymentRow = {
  id: string;
  receipt_no: string;
  student_id: string;
  batch_id: string;
  instalment_label: string;
  amount_pkr: number;
  paid_pkr: number;
  due_pkr: number;
  due_date: string;
  paid_at?: string;
  status: "Paid" | "Installment plan" | "Pending dues";
};

export type QuizQuestionRow = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
};

export type AssignmentRow = {
  id: string;
  course_id: string;
  batch_id: string;
  module_id?: string;
  kind: "assignment" | "quiz";
  title: string;
  module_name: string;
  instructions: string;
  due_date: string;
  due_at?: string;
  max_marks: number;
  pass_mark: number;
  required_for_certificate: boolean;
  submission_type: "file" | "github" | "both";
  time_limit_minutes?: number;
  created_by?: string;
};

export type SubmissionRow = {
  id: string;
  assignment_id: string;
  student_id: string;
  status: "not_submitted" | "submitted" | "graded";
  github_url?: string;
  file_name?: string;
  submitted_at?: string;
  score?: number;
  feedback?: string;
  answers?: Record<string, number>;
};

export type CertificateRow = {
  id: string;
  certificate_code: string;
  student_id: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  issue_date: string;
  instructor_name: string;
  grade: string;
};

export type ConversationRow = {
  id: string;
  kind: "direct" | "batch";
  batch_id?: string;
  participant_ids: string[];
};

export type MessageRow = {
  id: string;
  thread_id: string;
  sender_id: string;
  recipient_id?: string;
  batch_id?: string;
  body: string;
  sent_at: string;
  is_unread?: boolean;
};

export type AnnouncementRow = {
  id: string;
  batch_id: string;
  author_id: string;
  title: string;
  body: string;
  tag: string;
  live_link?: string;
  created_at: string;
  read_count: number;
  total_recipients: number;
};

export type AnnouncementReadRow = {
  announcement_id: string;
  user_id: string;
  read_at: string;
};

```
