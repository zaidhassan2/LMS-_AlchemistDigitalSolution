"use client";

import React, { useState } from "react";
import { ExternalLink, FileArchive } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Badges";
import { Input, Textarea } from "@/components/ui/FormControls";
import { HourTimeline } from "@/components/domain/DashboardItems";

export default function InstructorGradingPage() {
  const {
    submissions,
    assignments,
    profiles,
    gradeSubmission,
    searchQuery,
    toGradeCount,
  } = useAppStore();

  const pendingList = submissions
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

  const [selectedId, setSelectedId] = useState<string>(
    pendingList[0]?.id ?? ""
  );
  const [score, setScore] = useState("8");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const activeSub =
    pendingList.find((s) => s.id === selectedId) ?? pendingList[0] ?? null;
  const activeStudent = activeSub
    ? profiles.find((p) => p.id === activeSub.student_id)
    : null;
  const activeAsg = activeSub
    ? assignments.find((a) => a.id === activeSub.assignment_id)
    : null;

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSub) return;
    const numeric = Number(score);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 10) {
      setError("Enter a numeric grade between 0 and 10.");
      return;
    }
    if (!feedback.trim()) {
      setError("Write short actionable feedback before marking graded.");
      return;
    }
    setError("");
    gradeSubmission(activeSub.id, numeric, feedback.trim());
    setFeedback("");
    setScore("9");
  };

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
          title="Pending submissions"
          countText={`${pendingList.length} open`}
          className="lg:col-span-7"
        >
          {pendingList.length === 0 ? (
            <div className="rounded-row bg-mint-bg p-6 text-center text-ink font-semibold">
              All queued submissions have been graded.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingList.map((sub) => {
                const stu = profiles.find((p) => p.id === sub.student_id);
                const asg = assignments.find((a) => a.id === sub.assignment_id);
                const isSelected = activeSub?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(sub.id);
                      setError("");
                    }}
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
                    <StatusPill tone="butter">Needs grade</StatusPill>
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
          ) : (
            <form onSubmit={handleGrade} className="space-y-4">
              <div className="rounded-row bg-canvas p-4 space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                  {activeAsg.module_name}
                </p>
                <h3 className="font-heading text-[18px] font-semibold text-ink">
                  {activeStudent.full_name}
                </h3>
                <p className="text-[14px] text-text">{activeAsg.title}</p>

                {activeSub.github_url ? (
                  <a
                    href={activeSub.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline pt-1"
                  >
                    <ExternalLink size={15} strokeWidth={1.75} />
                    <span>Open GitHub repository</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink pt-1">
                    <FileArchive size={15} strokeWidth={1.75} />
                    <span>{activeSub.file_name}</span>
                  </span>
                )}
              </div>

              <Input
                label="Score (out of 10)"
                type="number"
                min={0}
                max={10}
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
                <p className="text-[13px] font-medium text-rose">{error}</p>
              )}

              <Button type="submit" variant="volt" fullWidth>
                Mark graded
              </Button>
            </form>
          )}
        </Widget>
      </div>
    </AppShell>
  );
}
