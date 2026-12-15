"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import * as enrollApi from "@/lib/api/enrollments";
import {
  CatalogCourse,
  EnrollmentRequest,
} from "@/lib/api/enrollments";
import { Widget } from "@/components/data/Widget";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { SegmentedControl } from "@/components/ui/Tabs";
import { formatPKR } from "@/lib/utils";

const STATUS_TONE: Record<string, "mint" | "butter" | "rose" | "neutral"> = {
  pending: "butter",
  approved: "mint",
  rejected: "rose",
  cancelled: "neutral",
};

export default function StudentBrowsePage() {
  const { scope, pushToast, refresh } = useAppStore();

  const [courses, setCourses] = useState<CatalogCourse[] | null>(null);
  const [requests, setRequests] = useState<EnrollmentRequest[]>([]);
  const [error, setError] = useState("");

  const [target, setTarget] = useState<CatalogCourse | null>(null);
  const [batchId, setBatchId] = useState("");
  const [plan, setPlan] = useState<"full" | "installment">("full");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [cat, reqs] = await Promise.all([
        enrollApi.getCatalog(scope),
        enrollApi.listMyEnrollmentRequests(scope),
      ]);
      setCourses(cat);
      setRequests(reqs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load courses.");
      setCourses([]);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const requestByCourse = useMemo(() => {
    const m = new Map<string, EnrollmentRequest>();
    for (const r of requests) {
      if (!m.has(r.course_id)) m.set(r.course_id, r);
    }
    return m;
  }, [requests]);

  const openRequest = (c: CatalogCourse) => {
    setTarget(c);
    setBatchId(c.batches.find((b) => b.seats_left > 0)?.id ?? c.batches[0]?.id ?? "");
    setPlan("full");
    setNote("");
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || submitting) return;
    if (!batchId) {
      setFormError("Choose a batch.");
      return;
    }
    setFormError("");
    setSubmitting(true);
    try {
      await enrollApi.createEnrollmentRequest(scope, {
        course_id: target.id,
        batch_id: batchId,
        fee_plan: plan,
        note: note.trim() || undefined,
      });
      pushToast("Enrolment request sent — an admin will review it.", "mint");
      setTarget(null);
      await load();
      await refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not submit the request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (r: EnrollmentRequest) => {
    try {
      await enrollApi.cancelEnrollmentRequest(scope, r.id);
      pushToast("Request cancelled.", "mint");
      await load();
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Could not cancel.", "rose");
    }
  };

  const instalmentAmount = (c: CatalogCourse) =>
    c.instalments_count > 0
      ? Math.ceil(c.fee_pkr / c.instalments_count)
      : c.fee_pkr;

  const activeBatches = (c: CatalogCourse) => c.batches;

  return (
    <AppShell role="student" title="Browse courses">
      {error && (
        <div className="rounded-panel bg-rose-bg px-5 py-4 flex items-center justify-between gap-3">
          <p className="text-[14px] font-medium text-rose">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      )}

      {requests.length > 0 && (
        <Widget title="Your enrolment requests" countText={`${requests.length}`}>
          <div className="space-y-2.5">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] text-ink">
                    {r.course_title ?? "Course"} · {r.batch_name ?? "Batch"}
                  </p>
                  <p className="text-[13px] text-muted mt-0.5">
                    {r.fee_plan === "installment" ? "Instalment plan" : "Full fee"}
                    {r.note ? ` · ${r.note}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={STATUS_TONE[r.status] ?? "neutral"}>
                    {r.status === "pending" ? "Pending" : r.status}
                  </StatusPill>
                  {r.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCancel(r)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Widget>
      )}

      {courses === null ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-panel bg-surface animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Widget title="Courses">
          <p className="rounded-row bg-canvas px-4 py-8 text-center text-[15px] text-muted">
            No courses are open for enrolment right now.
          </p>
        </Widget>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {courses.map((c) => {
            const req = requestByCourse.get(c.id);
            const batches = activeBatches(c);
            return (
              <article
                key={c.id}
                className="rounded-panel bg-surface shadow-subtle p-5 sm:p-6 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone="electric">{c.category}</StatusPill>
                      {c.tag && <StatusPill tone="neutral">{c.tag}</StatusPill>}
                    </div>
                    <h2 className="font-heading text-[20px] font-semibold text-ink mt-2">
                      {c.title}
                    </h2>
                    <p className="text-[13px] text-muted mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} strokeWidth={1.75} />
                        {c.duration_label || "Self-paced"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} strokeWidth={1.75} />
                        {c.modules_count} modules
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-[20px] font-bold text-ink">
                      {formatPKR(c.fee_pkr)}
                    </p>
                    <p className="text-[12px] text-muted">
                      or {c.instalments_count}× {formatPKR(instalmentAmount(c))}
                    </p>
                  </div>
                </div>

                <p className="text-[14px] text-muted line-clamp-2">{c.description}</p>

                {batches.length > 0 && (
                  <div className="space-y-1.5">
                    {batches.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-row bg-canvas px-3.5 py-2.5 text-[13px]"
                      >
                        <span className="font-semibold text-ink">{b.name}</span>
                        <span className="text-muted inline-flex items-center gap-1.5">
                          {b.timing && <span>{b.timing}</span>}
                          {b.start_date && <span>· starts {b.start_date}</span>}
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} strokeWidth={1.75} />
                            {b.seats_left} of {b.capacity} seats left
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-1">
                  {c.enrolled ? (
                    <StatusPill tone="mint">Enrolled</StatusPill>
                  ) : req?.status === "pending" ? (
                    <StatusPill tone="butter">Request pending</StatusPill>
                  ) : (
                    <Button
                      variant="volt"
                      size="sm"
                      disabled={batches.every((b) => b.seats_left <= 0)}
                      onClick={() => openRequest(c)}
                    >
                      Request enrolment
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target ? `Request enrolment — ${target.title}` : "Request enrolment"}
        subtitle="An admin reviews every request before enrolment"
        maxWidth="max-w-lg"
      >
        {target && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select
              label="Batch"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              options={target.batches.map((b) => ({
                value: b.id,
                label: `${b.name}${b.timing ? ` · ${b.timing}` : ""} — ${b.seats_left} seats left`,
              }))}
            />
            <div className="space-y-1.5">
              <p className="text-[14px] font-semibold text-ink">Fee plan</p>
              <SegmentedControl
                value={plan}
                onChange={setPlan}
                options={[
                  {
                    value: "full",
                    label: `Full · ${formatPKR(target.fee_pkr)}`,
                  },
                  {
                    value: "installment",
                    label: `${target.instalments_count}× ${formatPKR(instalmentAmount(target))}`,
                  },
                ]}
              />
            </div>
            <Textarea
              label="Note for the admin (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Preferred batch timing, referral…"
            />
            {formError && (
              <p role="alert" className="text-[14px] font-medium text-rose">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="electric" disabled={submitting}>
                {submitting ? "Sending…" : "Send request"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
