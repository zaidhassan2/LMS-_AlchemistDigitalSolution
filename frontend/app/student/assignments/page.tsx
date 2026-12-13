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
import { NotEnrolledNotice } from "@/components/domain/NotEnrolledNotice";
import * as submissionsApi from "@/lib/api/submissions";
import { Assignment, Submission } from "@/lib/types";

export default function StudentAssignmentsPage() {
  const {
    assignments,
    submissions,
    courses,
    enrollments,
    submitAssignment,
    searchQuery,
    scope,
    quizQuestions,
    refresh,
    pushToast,
  } = useAppStore();

  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    null
  );
  const [quizAssignment, setQuizAssignment] = useState<Assignment | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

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

  const handleSubmit = async (e: React.FormEvent) => {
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
    setUploadPct(wantsFile && file ? 0 : null);

    const payload = {
      github_url: wantsGithub ? trimmedUrl : undefined,
      file_name: wantsFile && file ? file.name : undefined,
      file: wantsFile ? file ?? undefined : undefined,
    };

    // File submissions upload direct to Storage (sign → PUT → confirm) with
    // a real progress bar; await it so the modal shows live progress and
    // surfaces errors instead of closing early.
    if (wantsFile && file) {
      try {
        await submissionsApi.submitAssignment(
          scope,
          activeAssignmentId,
          payload,
          setUploadPct
        );
        pushToast("Assignment submitted for instructor review.", "mint");
        await refresh();
        setActiveAssignmentId(null);
      } catch (err) {
        setFormError(
          err instanceof Error && err.message
            ? err.message
            : "Upload failed. Please try again."
        );
      } finally {
        setSubmitting(false);
        setUploadPct(null);
      }
      return;
    }

    submitAssignment(activeAssignmentId, payload);
    setTimeout(() => {
      setSubmitting(false);
      setUploadPct(null);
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
      {enrollments.length === 0 && <NotEnrolledNotice />}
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
            {uploadPct !== null && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-medium text-muted">
                    Uploading {file?.name}
                  </span>
                  <span className="text-[12px] font-bold text-ink">
                    {uploadPct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-pill bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-pill bg-electric transition-all"
                    style={{ width: `${uploadPct}%` }}
                  />
                </div>
              </div>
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
                {submitting
                  ? uploadPct !== null
                    ? `Uploading… ${uploadPct}%`
                    : "Submitting…"
                  : "Submit assignment"}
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
