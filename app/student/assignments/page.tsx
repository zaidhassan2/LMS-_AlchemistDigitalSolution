"use client";

import React, { useState } from "react";
import { ExternalLink, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Overlays";
import { Input } from "@/components/ui/FormControls";
import { HourTimeline } from "@/components/domain/DashboardItems";

export default function StudentAssignmentsPage() {
  const {
    assignments,
    submissions,
    courses,
    submitAssignment,
    searchQuery,
  } = useAppStore();

  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    null
  );
  const [githubUrl, setGithubUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [formError, setFormError] = useState("");

  const studentRows = assignments
    .filter((a) =>
      searchQuery
        ? a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.module_name.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .map((asg) => {
      const sub = submissions.find(
        (s) => s.assignment_id === asg.id && s.student_id === "prof-hamza"
      );
      const course = courses.find((c) => c.id === asg.course_id);
      return { asg, sub, course };
    });

  const activeAssignment = assignments.find((a) => a.id === activeAssignmentId);

  const openSubmitModal = (asgId: string) => {
    setActiveAssignmentId(asgId);
    setGithubUrl("");
    setFileName("");
    setFormError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignmentId) return;
    const trimmedUrl = githubUrl.trim();
    if (!trimmedUrl && !fileName) {
      setFormError("Provide a valid GitHub repository URL or attach a file.");
      return;
    }
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setFormError("URL must start with https:// or http://");
      return;
    }
    submitAssignment(activeAssignmentId, {
      github_url: trimmedUrl || undefined,
      file_name: fileName || undefined,
    });
    setActiveAssignmentId(null);
  };

  return (
    <AppShell
      role="student"
      title="Assignments"
      rightWidget={
        <HourTimeline
          title="Upcoming deadlines"
          blocks={[
            {
              id: "dl-1",
              hour: "14:00",
              title: "Express Student Attendance API",
              timeRange: "Due 14 Dec 2026",
              tone: "electric",
            },
            {
              id: "dl-2",
              hour: "16:00",
              title: "SQL Batch Dropout Query",
              timeRange: "Due 20 Dec 2026",
              tone: "butter",
            },
          ]}
        />
      }
    >
      <Widget
        title="Course assignments"
        countText={`${studentRows.length} items`}
      >
        <div className="space-y-3">
          {studentRows.map(({ asg, sub, course }) => {
            const status = sub?.status ?? "not_submitted";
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
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-muted">
                      Due {asg.due_date}
                    </span>
                    {status === "graded" ? (
                      <StatusPill tone="mint">
                        Graded {sub?.score}/{asg.max_score}
                      </StatusPill>
                    ) : status === "submitted" ? (
                      <StatusPill tone="electric">Submitted</StatusPill>
                    ) : (
                      <StatusPill tone="rose">Not submitted</StatusPill>
                    )}
                  </div>

                  {status === "not_submitted" ? (
                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() => openSubmitModal(asg.id)}
                    >
                      <Upload size={15} strokeWidth={1.75} />
                      Submit work
                    </Button>
                  ) : sub?.github_url ? (
                    <a
                      href={sub.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-electric hover:underline"
                    >
                      <span>View submission</span>
                      <ExternalLink size={14} strokeWidth={1.75} />
                    </a>
                  ) : (
                    <span className="text-[13px] font-medium text-muted">
                      {sub?.file_name}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Widget>

      <Modal
        open={Boolean(activeAssignment)}
        onClose={() => setActiveAssignmentId(null)}
        title="Submit assignment"
        subtitle={activeAssignment?.title}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="GitHub repository URL"
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/username/project-repo"
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="assignment-file"
              className="text-[14px] font-semibold text-ink"
            >
              Or upload archive (ZIP / PDF)
            </label>
            <input
              id="assignment-file"
              type="file"
              onChange={(e) =>
                setFileName(e.target.files?.[0]?.name ?? "")
              }
              className="rounded-row border border-line bg-canvas p-2.5 text-[14px] text-text"
            />
          </div>
          {formError && (
            <p className="text-[13px] font-medium text-rose">{formError}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setActiveAssignmentId(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="electric">
              Submit assignment
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
