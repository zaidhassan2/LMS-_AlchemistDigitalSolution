import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../lib/supabase";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate, formatBytes, toTitle } from "../utils/format";
import { assertCourseEditable } from "./content";
import { maybeIssueCertificate } from "./certificates";
import type { AssignmentCreateInput } from "../validation/assessments";

type Db = SupabaseClient;

export interface AssignmentDTO {
  id: string; course_id: string; batch_id: string; module_id?: string;
  kind: "assignment" | "quiz"; title: string; module_name: string;
  instructions: string; due_date: string; due_at?: string;
  max_score: number; pass_mark: number; required_for_certificate: boolean;
  submission_type: "file" | "github" | "both"; time_limit_minutes?: number;
}
export interface QuizQuestionDTO {
  id: string; question: string; options: string[];
  correct_index?: number; marks: number;
}
export interface SubmissionDTO {
  id: string; assignment_id: string; student_id: string;
  status: "not_submitted" | "submitted" | "graded";
  github_url?: string; file_name?: string; file_path?: string;
  submitted_at?: string; score?: number; feedback?: string;
  answers?: Record<string, number>; is_late?: boolean;
}

const GITHUB_RE = /^https:\/\/github\.com\/[\w.-]+(\/[\w.-]+)*\/?$/;

async function getAssignment(db: Db, id: string) {
  const { data, error } = await db.from("assignments").select("*").eq("id", id).single();
  if (error || !data) throw new HttpError(404, "Assignment not found.");
  return data;
}

function toAssignmentDTO(r: Record<string, unknown>, moduleName = "General"): AssignmentDTO {
  return {
    id: r.id as string,
    course_id: r.course_id as string,
    batch_id: (r.batch_id as string) ?? "",
    module_id: (r.module_id as string) ?? undefined,
    kind: r.kind as AssignmentDTO["kind"],
    title: r.title as string,
    module_name: moduleName,
    instructions: (r.instructions as string) ?? "",
    due_date: displayDate(r.deadline as string),
    due_at: r.deadline as string,
    max_score: (r.max_score as number) ?? 10,
    pass_mark: (r.pass_score as number) ?? 5,
    required_for_certificate: Boolean(r.required_for_certificate),
    submission_type: (r.submission_type as AssignmentDTO["submission_type"]) ?? "both",
    time_limit_minutes: (r.time_limit_minutes as number) ?? undefined,
  };
}

function toSubmissionDTO(r: Record<string, unknown>): SubmissionDTO {
  return {
    id: r.id as string,
    assignment_id: r.assignment_id as string,
    student_id: r.student_id as string,
    status: (r.status as SubmissionDTO["status"]) ?? "submitted",
    github_url: (r.github_url as string) ?? undefined,
    file_name: (r.file_name as string) ?? undefined,
    file_path: (r.file_path as string) ?? undefined,
    submitted_at: r.submitted_at ? displayDate(r.submitted_at as string) : undefined,
    score: (r.score as number) ?? undefined,
    feedback: (r.feedback as string) ?? undefined,
    answers: (r.answers as Record<string, number>) ?? undefined,
    is_late: Boolean(r.is_late),
  };
}

// ---------------------------------------------------------------------------
// Assignments
// ---------------------------------------------------------------------------
export async function listAssignments(db: Db, role: Role, userId: string): Promise<AssignmentDTO[]> {
  const { data, error } = await db.from("assignments").select("*").order("deadline");
  if (error) throw error;
  const moduleIds = Array.from(new Set((data ?? []).map((a) => a.module_id).filter(Boolean))) as string[];
  const { data: mods } = moduleIds.length
    ? await db.from("modules").select("id, title").in("id", moduleIds)
    : { data: [] };
  const modName = new Map((mods ?? []).map((m) => [m.id, m.title as string]));
  return (data ?? []).map((a) =>
    toAssignmentDTO(a, a.module_id ? modName.get(a.module_id as string) ?? "General" : "General"));
}

export async function createAssignment(db: Db, role: Role, userId: string, input: AssignmentCreateInput): Promise<AssignmentDTO> {
  await assertCourseEditable(db, role, userId, input.course_id);
  const { data: mod } = await db.from("modules").select("id, title").eq("id", input.module_id).eq("course_id", input.course_id).maybeSingle();
  if (!mod) throw new HttpError(400, "Module does not belong to this course.");

  // Pick the instructor's active batch for this course (matches mock behavior).
  const { data: batch } = await db.from("batches").select("id")
    .eq("course_id", input.course_id).eq("instructor_id", userId).eq("is_active", true).limit(1).maybeSingle();
  const batchId = batch?.id ?? (await db.from("batches").select("id").eq("course_id", input.course_id).limit(1).maybeSingle()).data?.id ?? null;

  if (new Date(input.deadline).getTime() <= Date.now()) {
    throw new HttpError(422, "Deadline must be in the future.");
  }
  if (input.pass_mark > input.max_marks) throw new HttpError(422, "Pass mark cannot exceed max marks.");
  if (input.kind === "quiz" && (!input.questions || input.questions.length === 0)) {
    throw new HttpError(422, "A quiz needs at least one MCQ question.");
  }

  const { data: asg, error } = await db.from("assignments").insert({
    course_id: input.course_id,
    batch_id: batchId,
    module_id: input.module_id,
    kind: input.kind,
    title: input.title,
    instructions: input.instructions,
    deadline: new Date(input.deadline).toISOString(),
    max_score: input.max_marks,
    pass_score: input.pass_mark,
    required_for_certificate: input.required_for_certificate,
    submission_type: input.submission_type,
    time_limit_minutes: input.time_limit_minutes ?? null,
    created_by: userId,
  }).select().single();
  if (error) throw new HttpError(500, "Could not create assignment.");

  if (input.kind === "quiz" && input.questions?.length) {
    // Answer keys are service-role-only at the DB layer now; write via service.
    const { error: qErr } = await serviceClient.from("quiz_questions").insert(
      input.questions.map((q, i) => ({
        assignment_id: asg.id, question: q.question, options: q.options,
        correct_index: q.correct_index, marks: q.marks, position: i + 1,
      }))
    );
    if (qErr) throw new HttpError(500, "Could not save quiz questions.");
  }
  return toAssignmentDTO(asg, mod.title);
}

export async function deleteAssignment(db: Db, role: Role, userId: string, assignmentId: string): Promise<void> {
  const asg = await getAssignment(db, assignmentId);
  await assertCourseEditable(db, role, userId, asg.course_id as string);
  await db.from("assignments").delete().eq("id", assignmentId);
}

// Quiz questions — students NEVER receive correct_index.
export async function listQuizQuestions(
  db: Db, role: Role, userId: string, assignmentId: string
): Promise<QuizQuestionDTO[]> {
  const asg = await getAssignment(db, assignmentId);
  if (asg.kind !== "quiz") throw new HttpError(400, "Not a quiz.");
  if (role === "student") {
    const { data: e } = await db.from("enrollments").select("id")
      .eq("student_id", userId).eq("course_id", asg.course_id as string).maybeSingle();
    if (!e) throw new HttpError(404, "Quiz not found.");
  } else if (role === "instructor") {
    await assertCourseEditable(db, role, userId, asg.course_id as string);
  }
  // Authorization above is enforced with the caller's client; the answer key
  // itself is then read with the service role so students never receive it.
  const { data, error } = await serviceClient.from("quiz_questions")
    .select("*").eq("assignment_id", assignmentId).order("position");
  if (error) throw error;
  return (data ?? []).map((q) => ({
    id: q.id as string,
    question: q.question as string,
    options: q.options as string[],
    ...(role === "student" ? {} : { correct_index: q.correct_index as number }),
    marks: q.marks as number,
  }));
}

// ---------------------------------------------------------------------------
// Submissions
// ---------------------------------------------------------------------------
async function canGrade(db: Db, role: Role, userId: string, assignment: Record<string, unknown>): Promise<boolean> {
  if (role === "admin") return true;
  if (role !== "instructor") return false;
  try {
    await assertCourseEditable(db, role, userId, assignment.course_id as string);
    return true;
  } catch {
    // Fall back to batch ownership.
    const { data: batch } = assignment.batch_id
      ? await db.from("batches").select("instructor_id").eq("id", assignment.batch_id as string).maybeSingle()
      : { data: null };
    return batch?.instructor_id === userId;
  }
}

export async function listSubmissions(db: Db, role: Role, userId: string): Promise<SubmissionDTO[]> {
  const { data, error } = await db.from("submissions").select("*").order("submitted_at", { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  if (role === "student") return rows.filter((s) => s.student_id === userId).map(toSubmissionDTO);
  if (role === "instructor") {
    const out: SubmissionDTO[] = [];
    for (const s of rows) {
      const { data: asg } = await db.from("assignments").select("course_id, batch_id").eq("id", s.assignment_id as string).maybeSingle();
      if (asg && (await canGrade(db, role, userId, asg))) out.push(toSubmissionDTO(s));
    }
    return out;
  }
  return rows.map(toSubmissionDTO);
}

export async function submitAssignment(
  db: Db, userId: string, assignmentId: string,
  payload: { github_url?: string; file_path?: string | null; file_name?: string | null }
): Promise<SubmissionDTO> {
  const asg = await getAssignment(db, assignmentId);
  if (asg.kind === "quiz") throw new HttpError(400, "Quizzes are submitted via the quiz endpoint.");

  const { data: enr } = await db.from("enrollments").select("id")
    .eq("student_id", userId).eq("course_id", asg.course_id as string).maybeSingle();
  if (!enr) throw new HttpError(403, "Not enrolled in this course.");

  // submission_type enforcement
  const st = asg.submission_type as string;
  const hasGh = Boolean(payload.github_url);
  const hasFile = Boolean(payload.file_path);
  if (payload.github_url && !GITHUB_RE.test(payload.github_url)) {
    throw new HttpError(422, "Must be an https://github.com/... link.");
  }
  if (st === "github" && !hasGh) throw new HttpError(422, "This assignment requires a GitHub link.");
  if (st === "file" && !hasFile) throw new HttpError(422, "This assignment requires a file upload.");
  if (st === "both" && !hasGh && !hasFile) throw new HttpError(422, "Provide a GitHub link or attach a file.");

  const { data: existing } = await db.from("submissions").select("id")
    .eq("assignment_id", assignmentId).eq("student_id", userId).maybeSingle();
  if (existing) throw new HttpError(409, "You already submitted this assignment.");

  const isLate = new Date(asg.deadline as string).getTime() < Date.now();
  // Trust-sensitive columns (is_late, submitted_at, score, status) are server
  // written only; authenticated clients have no INSERT grant on submissions.
  const { data, error } = await serviceClient.from("submissions").insert({
    assignment_id: assignmentId,
    student_id: userId,
    github_url: payload.github_url ?? null,
    file_path: payload.file_path ?? null,
    file_name: payload.file_name ?? null,
    is_late: isLate,
    submitted_at: new Date().toISOString(),
  }).select().single();
  if (error) {
    if (String(error.code) === "23505") throw new HttpError(409, "You already submitted this assignment.");
    throw new HttpError(500, "Could not submit.");
  }
  return toSubmissionDTO(data);
}

export async function gradeSubmission(
  db: Db, role: Role, userId: string, submissionId: string, score: number, feedback: string
): Promise<SubmissionDTO> {
  const { data: sub, error } = await db.from("submissions").select("*").eq("id", submissionId).single();
  if (error || !sub) throw new HttpError(404, "Submission not found.");
  const asg = await getAssignment(db, sub.assignment_id as string);
  if (!(await canGrade(db, role, userId, asg))) throw new HttpError(403, "Forbidden");
  if (sub.status === "graded") throw new HttpError(409, "Submission is already graded.");
  const max = (asg.max_score as number) ?? 10;
  if (score > max) throw new HttpError(422, `Score cannot exceed ${max} marks.`);

  const { data, error: upErr } = await serviceClient.from("submissions").update({
    status: "graded", score, feedback, graded_by: userId, graded_at: new Date().toISOString(),
  }).eq("id", submissionId).select().single();
  if (upErr) throw new HttpError(500, "Could not grade submission.");

  // Certificate check after grading
  await maybeIssueCertificate(sub.student_id as string, asg.course_id as string);
  return toSubmissionDTO(data);
}

export async function submissionFileUrl(db: Db, role: Role, userId: string, submissionId: string): Promise<{ url: string }> {
  const { data: sub } = await db.from("submissions").select("*").eq("id", submissionId).maybeSingle();
  if (!sub?.file_path) throw new HttpError(404, "No file on this submission.");
  if (role === "student" && sub.student_id !== userId) throw new HttpError(403, "Forbidden");
  const asg = await getAssignment(db, sub.assignment_id as string);
  if (role === "instructor" && !(await canGrade(db, role, userId, asg))) throw new HttpError(403, "Forbidden");
  const { objectUrl } = await import("./storage");
  return { url: await objectUrl("submissions", sub.file_path as string, { signed: true, expiresIn: 60 }) };
}

// ---------------------------------------------------------------------------
// Quiz attempts — server-side scoring; correct_index never leaves the server
// until after submission.
// ---------------------------------------------------------------------------
const MAX_QUIZ_ATTEMPTS = 3;

export async function submitQuizAttempt(
  db: Db, userId: string, assignmentId: string,
  answers: Record<string, number>, elapsedSeconds?: number
): Promise<{ score: number; max_score: number; pass_score: number; passed: boolean; correct: Record<string, boolean> }> {
  const asg = await getAssignment(db, assignmentId);
  if (asg.kind !== "quiz") throw new HttpError(400, "Not a quiz.");

  const { data: enr } = await db.from("enrollments").select("id")
    .eq("student_id", userId).eq("course_id", asg.course_id as string).maybeSingle();
  if (!enr) throw new HttpError(403, "Not enrolled in this course.");

  const limitMin = (asg.time_limit_minutes as number) ?? null;
  if (limitMin && elapsedSeconds !== undefined && elapsedSeconds > limitMin * 60 + 60) {
    throw new HttpError(422, "Time limit exceeded.");
  }

  const { count: attempts } = await db.from("quiz_attempts").select("id", { count: "exact", head: true })
    .eq("assignment_id", assignmentId).eq("student_id", userId);
  if ((attempts ?? 0) >= MAX_QUIZ_ATTEMPTS) throw new HttpError(429, "Maximum quiz attempts reached.");

  const { data: questions, error: qErr } = await serviceClient.from("quiz_questions").select("*").eq("assignment_id", assignmentId);
  if (qErr || !questions?.length) throw new HttpError(500, "Quiz has no questions.");

  // Score server-side
  let score = 0;
  const correct: Record<string, boolean> = {};
  for (const q of questions) {
    const chosen = answers[q.id as string];
    const ok = typeof chosen === "number" && chosen === (q.correct_index as number);
    correct[q.id as string] = ok;
    if (ok) score += (q.marks as number) ?? 1;
  }
  const maxScore = (asg.max_score as number) ?? 10;
  const passScore = (asg.pass_score as number) ?? 5;
  const passed = score >= passScore;

  // Server-scored inserts only; authenticated clients cannot write attempts.
  // The DB function takes a per-(assignment,student) advisory lock, so the
  // attempt limit cannot be bypassed by firing requests concurrently.
  const { error: aErr } = await serviceClient.rpc("record_quiz_attempt", {
    p_assignment: assignmentId,
    p_student: userId,
    p_answers: answers,
    p_score: score,
    p_passed: passed,
  });
  if (aErr) {
    if ((aErr.message || "").includes("Maximum quiz attempts")) {
      throw new HttpError(429, "Maximum quiz attempts reached.");
    }
    throw new HttpError(500, "Could not record attempt.");
  }

  // Mirror into submissions so the grading UI shows the result. Students have
  // no write path to graded submissions — this is a privileged server write.
  await serviceClient.from("submissions").upsert({
    assignment_id: assignmentId, student_id: userId, answers,
    score: Math.min(score, maxScore), status: "graded",
    graded_at: new Date().toISOString(), submitted_at: new Date().toISOString(),
  }, { onConflict: "assignment_id,student_id" });

  await maybeIssueCertificate(userId, asg.course_id as string);
  return { score, max_score: maxScore, pass_score: passScore, passed, correct };
}
