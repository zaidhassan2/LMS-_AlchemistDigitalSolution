"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Overlays";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Chip } from "@/components/ui/Badges";
import { useAppStore } from "@/lib/store";
import { assignmentSchema, AssignmentFormInput } from "@/lib/validation/lessons";
import { Course, Module, QuizQuestion } from "@/lib/types";

type QuizDraft = {
  question: string;
  options: string[];
  correct_index: number;
  marks: string;
};

const emptyQuiz: QuizDraft = {
  question: "",
  options: ["", "", "", ""],
  correct_index: 0,
  marks: "1",
};

export function AssignmentBuilderModal({
  open,
  onClose,
  courses,
  modules,
}: {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  modules: Module[];
}) {
  const { createAssignment, pushToast } = useAppStore();

  const [kind, setKind] = useState<"assignment" | "quiz">("assignment");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [moduleId, setModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxMarks, setMaxMarks] = useState("10");
  const [passMark, setPassMark] = useState("5");
  const [required, setRequired] = useState(false);
  const [submissionType, setSubmissionType] = useState<"file" | "github" | "both">("both");
  const [timeLimit, setTimeLimit] = useState("");
  const [questions, setQuestions] = useState<QuizDraft[]>([{ ...emptyQuiz }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const courseModules = useMemo(
    () => modules.filter((m) => m.course_id === courseId),
    [modules, courseId]
  );

  React.useEffect(() => {
    if (open) {
      setCourseId(courses[0]?.id ?? "");
      setModuleId("");
      setKind("assignment");
      setTitle("");
      setInstructions("");
      setDeadline("");
      setMaxMarks("10");
      setPassMark("5");
      setRequired(false);
      setSubmissionType("both");
      setTimeLimit("");
      setQuestions([{ ...emptyQuiz }]);
      setErrors({});
    }
  }, [open, courses]);

  React.useEffect(() => {
    if (!moduleId && courseModules.length) setModuleId(courseModules[0].id);
  }, [courseModules, moduleId]);

  const setQ = (idx: number, patch: Partial<QuizDraft>) =>
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      kind,
      course_id: courseId,
      module_id: moduleId,
      title,
      instructions,
      deadline,
      max_marks: maxMarks,
      pass_mark: passMark,
      required_for_certificate: required,
      submission_type: submissionType,
      time_limit_minutes: timeLimit ? Number(timeLimit) : undefined,
      questions:
        kind === "quiz"
          ? questions.map((q) => ({
              question: q.question,
              options: q.options,
              correct_index: q.correct_index,
              marks: Number(q.marks) || 1,
            }))
          : undefined,
    };

    const parsed = assignmentSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    createAssignment(parsed.data as AssignmentFormInput);
    setTimeout(() => {
      setSubmitting(false);
      onClose();
    }, 500);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === "quiz" ? "New quiz" : "New assignment"}
      subtitle="Published to the selected batch straight away"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type switch */}
        <div className="flex gap-2">
          <Chip active={kind === "assignment"} onClick={() => setKind("assignment")}>
            Assignment
          </Chip>
          <Chip active={kind === "quiz"} onClick={() => setKind("quiz")}>
            Quiz
          </Chip>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Course"
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setModuleId("");
            }}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
            error={errors.course_id}
          />
          <Select
            label="Module"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            options={courseModules.map((m) => ({
              value: m.id,
              label: m.title,
            }))}
            error={errors.module_id}
          />
        </div>

        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "quiz" ? "e.g. Module 2 checkpoint quiz" : "e.g. Build a responsive navbar"}
          error={errors.title}
        />

        <div>
          <label
            htmlFor="asg-instructions"
            className="block text-[13px] font-semibold text-text mb-1.5"
          >
            Instructions
          </label>
          <textarea
            id="asg-instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={4}
            placeholder="What students must do, which files to submit, and how it is graded..."
            aria-invalid={Boolean(errors.instructions)}
            aria-describedby={errors.instructions ? "asg-instructions-error" : undefined}
            className="w-full rounded-row border border-line bg-surface px-3.5 py-2.5 text-[16px] text-ink placeholder:text-muted focus:outline-none focus:border-electric focus:ring-2 focus:ring-electric/20"
          />
          {errors.instructions && (
            <p id="asg-instructions-error" className="mt-1 text-[13px] text-rose font-medium">
              {errors.instructions}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Deadline"
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            error={errors.deadline}
          />
          <Input
            label="Max marks"
            type="number"
            min={1}
            value={maxMarks}
            onChange={(e) => setMaxMarks(e.target.value)}
            error={errors.max_marks}
          />
          <Input
            label="Pass mark"
            type="number"
            min={0}
            value={passMark}
            onChange={(e) => setPassMark(e.target.value)}
            error={errors.pass_mark}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Submission type"
            value={submissionType}
            onChange={(e) =>
              setSubmissionType(e.target.value as typeof submissionType)
            }
            options={[
              { value: "file", label: "File upload" },
              { value: "github", label: "GitHub link" },
              { value: "both", label: "File or GitHub link" },
            ]}
          />
          {kind === "quiz" && (
            <Input
              label="Time limit (minutes, optional)"
              type="number"
              min={1}
              max={600}
              value={timeLimit}
              onChange={(e) => setTimeLimit(e.target.value)}
              placeholder="e.g. 20"
              error={errors.time_limit_minutes}
            />
          )}
        </div>

        <label className="flex items-center gap-2.5 text-[15px] font-medium text-text cursor-pointer select-none">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2F5BFF]"
          />
          Required for certificate
        </label>

        {kind === "quiz" && (
          <div className="space-y-3 rounded-widget bg-canvas p-4">
            <div className="flex items-center justify-between">
              <p className="font-heading text-[15px] font-semibold text-ink">
                MCQ questions
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((qs) => [...qs, { ...emptyQuiz }])}
              >
                <Plus size={15} strokeWidth={2} />
                Add question
              </Button>
            </div>
            {questions.map((q, qi) => (
              <div key={qi} className="rounded-row bg-surface p-3.5 space-y-2.5 border border-line">
                <div className="flex items-start justify-between gap-2">
                  <Input
                    label={`Question ${qi + 1}`}
                    value={q.question}
                    onChange={(e) => setQ(qi, { question: e.target.value })}
                    placeholder="Type the question..."
                  />
                  <button
                    type="button"
                    aria-label={`Remove question ${qi + 1}`}
                    onClick={() =>
                      setQuestions((qs) => qs.filter((_, i) => i !== qi))
                    }
                    className="mt-6 w-8 h-8 rounded-pill text-rose hover:bg-rose-bg inline-flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={15} strokeWidth={1.75} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={q.correct_index === oi}
                        onChange={() => setQ(qi, { correct_index: oi })}
                        aria-label={`Question ${qi + 1} option ${oi + 1} is correct`}
                        className="w-4 h-4 accent-[#1F9D55]"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...q.options];
                          next[oi] = e.target.value;
                          setQ(qi, { options: next });
                        }}
                        placeholder={`Option ${oi + 1}`}
                        aria-label={`Question ${qi + 1} option ${oi + 1}`}
                        className="flex-1 rounded-row border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-electric"
                      />
                    </div>
                  ))}
                </div>
                <Input
                  label="Marks for this question"
                  type="number"
                  min={1}
                  max={100}
                  value={q.marks}
                  onChange={(e) => setQ(qi, { marks: e.target.value })}
                />
              </div>
            ))}
            {errors.questions && (
              <p className="text-[13px] text-rose font-medium">{errors.questions}</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="electric" disabled={submitting}>
            {submitting ? "Publishing…" : kind === "quiz" ? "Publish quiz" : "Publish assignment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
