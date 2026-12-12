import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Assignment, QuizQuestion } from "@/lib/types";
import { AssignmentFormInput } from "@/lib/validation/lessons";

export async function listAssignments(scope: Scope): Promise<Assignment[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Assignment[] }>("/assignments");
    return res.data;
  }
  await apiDelay(120);
  let items = [...db.assignments];
  if (scope.role === "student") {
    const { courseIds, batchIds } = studentScope(scope);
    items = items.filter(
      (a) => courseIds.includes(a.course_id) || batchIds.includes(a.batch_id)
    );
  } else if (scope.role === "instructor") {
    const s = instructorScope(scope);
    items = items.filter(
      (a) => s.courseIds.includes(a.course_id) || s.batchIds.includes(a.batch_id)
    );
  }
  return items;
}

export async function listQuizQuestions(
  assignmentId: string
): Promise<QuizQuestion[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{
      data: { id: string; question: string; options: string[]; correct_index?: number; marks: number }[];
    }>(`/assignments/${assignmentId}/questions`);
    return res.data.map((q) => ({ ...q, correct_index: q.correct_index ?? -1 }));
  }
  await apiDelay(120);
  return (db.quizQuestions[assignmentId] ?? []).map((q) => ({
    ...q,
    options: [...q.options],
  }));
}

export async function createAssignment(
  scope: Scope,
  input: AssignmentFormInput
): Promise<Assignment> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Assignment }>("/assignments", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.data;
  }
  await apiDelay(450);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  const course = db.courses.find((c) => c.id === input.course_id);
  if (!course) throw new Error("Course not found.");
  const courseModule = db.modules.find((m) => m.id === input.module_id);
  const batch =
    db.batches.find(
      (b) => b.course_id === input.course_id && b.instructor_id === scope.userId
    ) ?? db.batches.find((b) => b.course_id === input.course_id);

  const assignment: Assignment = {
    id: `asg-${Date.now().toString(36)}`,
    course_id: input.course_id,
    batch_id: batch?.id ?? "batch-web-04",
    module_id: input.module_id,
    kind: input.kind,
    title: input.title,
    module_name: courseModule?.title ?? "General",
    instructions: input.instructions,
    due_date: new Date(input.deadline).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    max_score: input.max_marks,
    pass_mark: input.pass_mark,
    required_for_certificate: input.required_for_certificate,
    submission_type: input.submission_type,
    time_limit_minutes: input.time_limit_minutes,
  };
  db.assignments.push(assignment);

  if (input.kind === "quiz" && input.questions?.length) {
    db.quizQuestions[assignment.id] = input.questions.map((q, i) => ({
      id: `${assignment.id}-q${i}`,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      marks: q.marks,
    }));
  }
  return { ...assignment };
}

export async function deleteAssignment(
  scope: Scope,
  assignmentId: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await apiFetch(`/assignments/${assignmentId}`, { method: "DELETE" });
    return;
  }
  await apiDelay(300);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  db.assignments = db.assignments.filter((a) => a.id !== assignmentId);
  db.submissions = db.submissions.filter((s) => s.assignment_id !== assignmentId);
  delete db.quizQuestions[assignmentId];
}
