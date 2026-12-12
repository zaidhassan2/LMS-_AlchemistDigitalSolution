import { z } from "zod";

// Mirrors /lib/validation/lessons.ts assignmentSchema/gradeSchema/submissionSchema.

const uuid = z.string().uuid("Invalid id.");

export const quizQuestionSchema = z.object({
  question: z.string().trim().min(5, "Question is too short."),
  options: z.array(z.string().trim().min(1, "Option cannot be empty.")).length(4, "Each question needs exactly 4 options."),
  correct_index: z.number().int().min(0).max(3),
  marks: z.coerce.number().min(1).max(100),
});

export const assignmentCreateSchema = z.object({
  kind: z.enum(["assignment", "quiz"]),
  course_id: uuid,
  module_id: uuid,
  title: z.string().trim().min(4, "Title is required.").max(140),
  instructions: z.string().trim().min(10, "Instructions must be at least 10 characters.").max(2000),
  deadline: z.string().min(1, "Deadline is required."),
  max_marks: z.coerce.number().int().min(1, "Max marks must be at least 1.").max(500),
  pass_mark: z.coerce.number().min(0, "Pass mark cannot be negative."),
  required_for_certificate: z.boolean(),
  submission_type: z.enum(["file", "github", "both"]),
  time_limit_minutes: z.coerce.number().int().min(1).max(600).optional(),
  questions: z.array(quizQuestionSchema).optional(),
});
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;

export const gradeSchema = z.object({
  score: z.coerce.number().min(0, "Score cannot be negative.").max(500, "Score is above the maximum marks."),
  feedback: z.string().trim().min(5, "Write short actionable feedback.").max(2000),
});

export const submissionBodySchema = z.object({
  assignment_id: uuid,
  github_url: z.string().trim().optional(),
});

export const quizAttemptSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  elapsed_seconds: z.coerce.number().int().min(0).max(86400).optional(),
});

export const assignmentIdParams = z.object({ assignmentId: uuid });
export const submissionIdParams = z.object({ submissionId: uuid });
export const certificateIdParams = z.object({ certificateId: z.string().trim().min(4).max(40) });
