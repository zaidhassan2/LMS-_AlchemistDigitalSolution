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
  const { enrollments, submissions, certificates, pushToast } = useAppStore();
  const webEnr = enrollments.find((e) => e.id === "enr-hamza-web");
  const lessonsLeft = Math.max(
    0,
    (webEnr?.lessons_total ?? 30) - (webEnr?.lessons_completed ?? 26)
  );
  const assignment1Done = submissions.some(
    (s) =>
      s.assignment_id === "asg-1" &&
      s.student_id === "prof-hamza" &&
      s.status !== "not_submitted"
  );
  const assignmentsLeft = assignment1Done ? 0 : 1;
  const isUnlockedLive = lessonsLeft === 0 && assignmentsLeft === 0;

  const livePct = isUnlockedLive
    ? 100
    : Math.min(96, Math.max(86, webEnr?.progress_pct ?? 86));

  const [viewMode, setViewMode] = useState<"live" | "sample">(
    isUnlockedLive ? "sample" : "live"
  );

  const sampleCert = certificates[0];

  return (
    <AppShell role="student" title="Certificate">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "live", label: "My Progress (Web Dev B-04)" },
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
                sublabel="Web Dev — Batch 04"
              />
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="font-display text-[22px] font-semibold text-ink">
                  Almost ready for graduation
                </h2>
                <p className="text-[15px] text-text mt-1">
                  {lessonsLeft} lessons and {assignmentsLeft} assignment left
                  before Forgeline issues your verified certificate.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3 rounded-row bg-mint-bg px-4 py-3 text-[14px] font-semibold text-ink">
                  <CheckCircle2
                    size={18}
                    strokeWidth={2}
                    className="text-mint shrink-0"
                  />
                  <span>Fee instalments verified (Receipt FGL-R-1182)</span>
                </div>
                <div className="flex items-center gap-3 rounded-row bg-butter-bg px-4 py-3 text-[14px] font-semibold text-ink">
                  <Clock
                    size={18}
                    strokeWidth={2}
                    className="text-ink shrink-0"
                  />
                  <span>
                    Complete remaining {lessonsLeft} recorded lessons in Course
                    Player
                  </span>
                </div>
                <div className="flex items-center gap-3 rounded-row bg-electric-50 px-4 py-3 text-[14px] font-semibold text-ink">
                  <Clock
                    size={18}
                    strokeWidth={2}
                    className="text-electric shrink-0"
                  />
                  <span>
                    Submit Express Student Attendance API assignment
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Widget>
      ) : (
        <div className="space-y-4">
          <CertificatePreview
            certificate={
              isUnlockedLive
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
