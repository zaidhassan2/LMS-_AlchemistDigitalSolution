"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/Overlays";
import { Button } from "@/components/ui/Button";
import { Assignment, QuizQuestion } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { submitQuizAttempt } from "@/lib/api/submissions";
import { isSupabaseConfigured } from "@/lib/supabase/client";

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
  const { submitAssignment, scope, refresh, pushToast } = useAppStore();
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

  const handleSubmit = async () => {
    if (submitting || !allAnswered) return;
    setSubmitting(true);
    if (isSupabaseConfigured()) {
      try {
        const res = await submitQuizAttempt(scope, assignment.id, answers);
        setResult({ score: res.score, passed: res.passed });
        void refresh();
      } catch (e) {
        setResult(null);
        pushToast(e instanceof Error ? e.message : "Quiz submission failed.", "rose");
      } finally {
        setSubmitting(false);
      }
      return;
    }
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
