"use client";

import React, { useState } from "react";
import Image from "next/image";
import { CheckCircle2, Clock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { ProgressRing } from "@/components/data/Progress";
import { SegmentedControl } from "@/components/ui/Tabs";
import { CertificatePreview } from "@/components/domain/CertificateAndReceipt";
import { NotEnrolledNotice } from "@/components/domain/NotEnrolledNotice";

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
      {enrollments.length === 0 && <NotEnrolledNotice />}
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
            <div className="relative w-24 h-20 rounded-[12px] overflow-hidden shrink-0 border border-line">
              <Image
                src="/images/verify-grad.jpg"
                alt="Forgeline graduates with completed coursework"
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>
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
