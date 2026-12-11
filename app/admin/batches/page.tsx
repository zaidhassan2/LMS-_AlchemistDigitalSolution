"use client";

import React, { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

export default function AdminBatchesPage() {
  const {
    batches,
    courses,
    profiles,
    attendance,
    createBatch,
    toggleAttendanceCell,
    searchQuery,
  } = useAppStore();

  const [selectedBatchId, setSelectedBatchId] = useState(
    batches[0]?.id ?? "batch-web-04"
  );
  const [newModalOpen, setNewModalOpen] = useState(false);

  const [batchName, setBatchName] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [instructorId, setInstructorId] = useState("prof-ayesha");
  const [startDate, setStartDate] = useState("05 Jan 2027");
  const [timing, setTiming] = useState("Mon/Wed · 7:00 PM");
  const [error, setError] = useState("");

  const instructors = profiles.filter((p) => p.role === "instructor");

  const visibleBatches = batches.filter((b) =>
    searchQuery
      ? b.name.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const activeBatch =
    batches.find((b) => b.id === selectedBatchId) ?? batches[0];
  const batchAttendance = attendance.filter(
    (a) => a.batch_id === activeBatch?.id
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) {
      setError("Batch name is required.");
      return;
    }
    setError("");
    createBatch({
      name: batchName.trim(),
      course_id: courseId,
      instructor_id: instructorId,
      start_date: startDate,
      timing,
    });
    setBatchName("");
    setNewModalOpen(false);
  };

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
          <Button
            variant="volt"
            size="sm"
            onClick={() => setNewModalOpen(true)}
          >
            <Plus size={16} strokeWidth={2} />
            New batch
          </Button>
        }
      >
        <div className="space-y-2.5">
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
                  {batch.start_date} · {batch.student_count} students
                </div>
                <div className="md:text-right font-display text-[15px] font-semibold text-electric">
                  {batch.attendance_pct}% attend.
                </div>
              </button>
            );
          })}
        </div>
      </Widget>

      {/* Batch Detail + Attendance Grid */}
      {activeBatch && (
        <Widget
          title={`${activeBatch.name} — Attendance grid`}
          countText="Click cell to toggle present / absent"
        >
          {batchAttendance.length === 0 ? (
            <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
              No attendance sessions logged yet for this newly created batch.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2.5 px-3">Student</th>
                    {[1, 2, 3, 4, 5, 6].map((s) => (
                      <th key={s} className="py-2.5 px-2 text-center">
                        S{s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {batchAttendance.map((rec) => {
                    const stu = profiles.find((p) => p.id === rec.student_id);
                    return (
                      <tr key={rec.student_id}>
                        <td className="py-3 px-3 font-semibold text-[15px] text-ink">
                          {stu?.full_name}
                        </td>
                        {rec.sessions.map((present, idx) => (
                          <td key={idx} className="py-3 px-2 text-center">
                            <button
                              type="button"
                              aria-label={`Toggle session ${idx + 1} for ${stu?.full_name}`}
                              onClick={() =>
                                toggleAttendanceCell(
                                  rec.batch_id,
                                  rec.student_id,
                                  idx
                                )
                              }
                              className={`w-9 h-9 rounded-row inline-flex items-center justify-center transition-colors ${
                                present
                                  ? "bg-mint-bg text-mint"
                                  : "bg-rose-bg text-rose"
                              }`}
                            >
                              {present ? (
                                <Check size={16} strokeWidth={2.2} />
                              ) : (
                                <X size={16} strokeWidth={2.2} />
                              )}
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Widget>
      )}

      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Create new batch"
        subtitle="Schedule an upcoming cohort"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Batch name"
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
            placeholder="e.g. Frontend — Batch 06"
            error={error}
          />
          <Select
            label="Course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
          />
          <Select
            label="Instructor"
            value={instructorId}
            onChange={(e) => setInstructorId(e.target.value)}
            options={instructors.map((i) => ({
              value: i.id,
              label: i.full_name,
            }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="Weekly timing"
              value={timing}
              onChange={(e) => setTiming(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setNewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="electric">
              Create batch
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
