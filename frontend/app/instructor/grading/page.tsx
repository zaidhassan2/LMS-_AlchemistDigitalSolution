"use client";

import React, { useState } from "react";
import { ExternalLink, FileArchive } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { submissionFileUrl } from "@/lib/api/submissions";
import { isSupabaseConfigured } from "@/lib/supabase/client";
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
    scope,
    pushToast,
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
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isSupabaseConfigured()) {
                        pushToast(`File: ${activeSub.file_name}`, "electric");
                        return;
                      }
                      try {
                        const url = await submissionFileUrl(scope, activeSub.id);
                        window.open(url, "_blank", "noopener");
                      } catch {
                        pushToast("Could not load the submitted file.", "rose");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline pt-1"
                  >
                    <FileArchive size={15} strokeWidth={1.75} />
                    <span>{activeSub.file_name}</span>
                  </button>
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
