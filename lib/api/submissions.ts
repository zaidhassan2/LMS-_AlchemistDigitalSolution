import { apiDelay } from "./client";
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
  payload: { github_url?: string; file_name?: string; answers?: Record<string, number> }
): Promise<Submission> {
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
