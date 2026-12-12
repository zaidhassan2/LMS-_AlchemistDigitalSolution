import { z } from "zod";
import { videoSourceUrlSchema, httpsUrlSchema } from "./common";

export const lessonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Lesson title is required.")
    .max(120, "Title is too long."),
  type: z.enum(["Video", "Notes", "Code"]),
  duration: z
    .string()
    .trim()
    .min(1, "Duration is required.")
    .max(30),
  video_source: z.enum(["file", "url"]),
  video_url: z.string().trim(),
  overview: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["Draft", "Published"]).default("Draft"),
});

export type LessonFormInput = z.infer<typeof lessonSchema>;

export function validateLessonVideo(
  input: Pick<LessonFormInput, "video_source" | "video_url">
): string | null {
  if (input.video_source === "url") {
    const parsed = videoSourceUrlSchema.safeParse(input.video_url);
    if (!parsed.success) {
      return parsed.error.issues[0]?.message ?? "Invalid video URL.";
    }
  }
  return null;
}

export const moduleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Module title is required.")
    .max(120, "Title is too long."),
});

export const assignmentSchema = z
  .object({
    kind: z.enum(["assignment", "quiz"]),
    course_id: z.string().min(1, "Choose a course."),
    module_id: z.string().min(1, "Choose a module."),
    title: z
      .string()
      .trim()
      .min(4, "Title is required.")
      .max(140, "Title is too long."),
    instructions: z
      .string()
      .trim()
      .min(10, "Instructions must be at least 10 characters.")
      .max(2000, "Instructions are too long."),
    deadline: z.string().min(1, "Deadline is required."),
    max_marks: z.coerce
      .number()
      .int()
      .min(1, "Max marks must be at least 1.")
      .max(500, "Max marks is too large."),
    pass_mark: z.coerce
      .number()
      .min(0, "Pass mark cannot be negative."),
    required_for_certificate: z.boolean(),
    submission_type: z.enum(["file", "github", "both"]),
    time_limit_minutes: z.coerce.number().int().min(1).max(600).optional(),
    questions: z
      .array(
        z.object({
          question: z.string().trim().min(5, "Question is too short."),
          options: z
            .array(z.string().trim().min(1, "Option cannot be empty."))
            .length(4, "Each question needs exactly 4 options."),
          correct_index: z.number().int().min(0).max(3),
          marks: z.coerce.number().min(1).max(100),
        })
      )
      .optional(),
  })
  .refine((v) => v.pass_mark <= v.max_marks, {
    message: "Pass mark cannot exceed max marks.",
    path: ["pass_mark"],
  })
  .refine(
    (v) =>
      v.kind !== "quiz" ||
      (v.questions && v.questions.length > 0 &&
        v.questions.every((q) => q.question.trim().length >= 5)),
    {
      message: "A quiz needs at least one complete MCQ question.",
      path: ["questions"],
    }
  )
  .refine((v) => new Date(v.deadline).getTime() > Date.now(), {
    message: "Deadline must be in the future.",
    path: ["deadline"],
  });

export type AssignmentFormInput = z.infer<typeof assignmentSchema>;

export const gradeSchema = z.object({
  score: z.coerce
    .number()
    .min(0, "Score cannot be negative.")
    .max(500, "Score is above the maximum marks."),
  feedback: z
    .string()
    .trim()
    .min(5, "Write short actionable feedback.")
    .max(2000, "Feedback is too long."),
});

export const submissionSchema = z
  .object({
    github_url: z.string().trim().optional(),
    file_name: z.string().trim().optional(),
  })
  .refine(
    (v) =>
      (v.github_url && /^https:\/\/github\.com\//.test(v.github_url)) ||
      Boolean(v.file_name),
    { message: "Provide a GitHub link or attach a file." }
  );

export const liveLinkSchema = httpsUrlSchema;
