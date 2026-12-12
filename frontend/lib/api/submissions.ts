import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Submission } from "@/lib/types";

function canGrade(scope: Scope, submission: Submission): boolean {
  if (scope.role === "admin") return true;
  if (scope.role !== "instructor") return false;
  const asg = db.assignments.find((a) => a.id === submission.assignment_id);
  if (!asg) return false;
  const course = db.courses.find((c) => c.id === asg.course_id);
  return (
    course?.instructor_id === scope.userId ||
    course?.created_by === scope.userId ||
    db.batches.some(
      (b) => b.id === asg.batch_id && b.instructor_id === scope.userId
    )
  );
}

export async function listSubmissions(scope: Scope): Promise<Submission[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Submission[] }>("/submissions");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "student") {
    return db.submissions
      .filter((s) => s.student_id === scope.userId)
      .map((s) => ({ ...s }));
  }
  if (scope.role === "instructor") {
    return db.submissions.filter((s) => canGrade(scope, s));
  }
  return db.submissions.map((s) => ({ ...s }));
}

export async function submitAssignment(
  scope: Scope,
  assignmentId: string,
  payload: {
    github_url?: string;
    file_name?: string;
    answers?: Record<string, number>;
    file?: File;
  }
): Promise<Submission> {
  if (isSupabaseConfigured()) {
    if (payload.answers) {
      throw new Error("Quizzes must be submitted via submitQuizAttempt.");
    }
    const fd = new FormData();
    fd.append("assignment_id", assignmentId);
    if (payload.github_url) fd.append("github_url", payload.github_url);
    if (payload.file) fd.append("file", payload.file);
    const res = await apiFetch<{ data: Submission }>("/submissions", {
      method: "POST",
      body: fd,
    });
    return res.data;
  }
  await apiDelay(400);
  if (scope.role !== "student") throw new Error("Forbidden");
  const asg = db.assignments.find((a) => a.id === assignmentId);
  if (!asg) throw new Error("Assignment not found.");
  const enrolled = db.enrollments.some(
    (e) => e.student_id === scope.userId && e.course_id === asg.course_id
  );
  if (!enrolled) throw new Error("Not enrolled in this course.");

  const existing = db.submissions.find(
    (s) => s.assignment_id === assignmentId && s.student_id === scope.userId
  );
  if (existing) {
    existing.status = "submitted";
    existing.github_url = payload.github_url;
    existing.file_name = payload.file_name;
    existing.answers = payload.answers;
    existing.submitted_at = "11 Dec 2026 · Just now";
    return { ...existing };
  }
  const sub: Submission = {
    id: `sub-${Date.now().toString(36)}`,
    assignment_id: assignmentId,
    student_id: scope.userId,
    status: "submitted",
    github_url: payload.github_url,
    file_name: payload.file_name,
    answers: payload.answers,
    submitted_at: "11 Dec 2026 · Just now",
  };
  db.submissions.push(sub);
  return { ...sub };
}

export async function gradeSubmission(
  scope: Scope,
  submissionId: string,
  score: number,
  feedback: string
): Promise<Submission> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Submission }>(
      `/submissions/${submissionId}/grade`,
      { method: "PATCH", body: JSON.stringify({ score, feedback }) }
    );
    return res.data;
  }
  await apiDelay(350);
  const sub = db.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error("Submission not found.");
  if (!canGrade(scope, sub)) throw new Error("Forbidden");
  const asg = db.assignments.find((a) => a.id === sub.assignment_id);
  if (asg && score > asg.max_score) {
    throw new Error(`Score cannot exceed ${asg.max_score} marks.`);
  }
  sub.status = "graded";
  sub.score = score;
  sub.feedback = feedback;
  return { ...sub };
}

export type QuizAttemptResult = {
  score: number;
  max_score: number;
  pass_score: number;
  passed: boolean;
  correct: Record<string, boolean>;
};

export async function submitQuizAttempt(
  scope: Scope,
  assignmentId: string,
  answers: Record<string, number>
): Promise<QuizAttemptResult> {
  if (!isSupabaseConfigured()) {
    // Mock fallback: score locally against stored questions.
    const qs = db.quizQuestions[assignmentId] ?? [];
    const asg = db.assignments.find((a) => a.id === assignmentId);
    const score = qs.reduce(
      (sum, q) => sum + (answers[q.id] === q.correct_index ? q.marks : 0),
      0
    );
    const max = asg?.max_score ?? qs.reduce((s, q) => s + q.marks, 0);
    return {
      score,
      max_score: max,
      pass_score: asg?.pass_mark ?? 0,
      passed: score >= (asg?.pass_mark ?? 0),
      correct: Object.fromEntries(
        qs.map((q) => [q.id, answers[q.id] === q.correct_index])
      ),
    };
  }
  const res = await apiFetch<{ data: QuizAttemptResult }>(
    `/assignments/${assignmentId}/quiz-attempt`,
    { method: "POST", body: JSON.stringify({ answers }) }
  );
  return res.data;
}

export async function submissionFileUrl(
  scope: Scope,
  submissionId: string
): Promise<string> {
  const res = await apiFetch<{ data: { url: string } }>(
    `/submissions/${submissionId}/file-url`
  );
  return res.data.url;
}
