import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Assignment, QuizQuestion } from "@/lib/types";
import { AssignmentFormInput } from "@/lib/validation/lessons";

export async function listAssignments(scope: Scope): Promise<Assignment[]> {
  const res = await apiFetch<{ data: Assignment[] }>("/assignments");
  return res.data;
}

export async function listQuizQuestions(
  assignmentId: string
): Promise<QuizQuestion[]> {
  const res = await apiFetch<{
    data: { id: string; question: string; options: string[]; correct_index?: number; marks: number }[];
  }>(`/assignments/${assignmentId}/questions`);
  return res.data.map((q) => ({ ...q, correct_index: q.correct_index ?? -1 }));
}

export async function createAssignment(
  scope: Scope,
  input: AssignmentFormInput
): Promise<Assignment> {
  const res = await apiFetch<{ data: Assignment }>("/assignments", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function deleteAssignment(
  scope: Scope,
  assignmentId: string
): Promise<void> {
  await apiFetch(`/assignments/${assignmentId}`, { method: "DELETE" });
}
