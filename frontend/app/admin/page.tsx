"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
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

  // Real aggregates computed from the scoped store data — no mock fixtures.
  const academyStats = {
    activeStudents: new Set(enrollments.map((e) => e.student_id)).size,
    avgBatchCompletion: batches.length
      ? Math.round(
          batches.reduce((sum, b) => sum + b.completion_pct, 0) / batches.length
        )
      : 0,
    activeBatchesCount: batches.filter((b) => b.is_active).length,
  };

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

  const bestCompletion = batches.length
    ? Math.max(...batches.map((b) => b.completion_pct))
    : 0;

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
          meta={`${batches.length} cohorts tracked`}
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
