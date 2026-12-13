import { z } from "zod";
import { pakistanPhoneSchema, emailSchema } from "./common";

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .min(6, "Password must be at least 6 characters."),
});

export const registerStudentSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(80, "Full name is too long."),
  email: emailSchema,
  phone: pakistanPhoneSchema,
  course_id: z.string().min(1, "Choose a course."),
  batch_id: z.string().min(1, "Choose a batch."),
  fee_plan: z.enum(["full", "installment", "pending"]),
  instalments_count: z.coerce
    .number()
    .int("Instalments must be a whole number.")
    .min(1, "At least 1 instalment.")
    .max(12, "At most 12 instalments."),
  first_payment_pkr: z.coerce
    .number()
    .positive("First payment must be greater than 0.")
    .max(10_000_000, "Amount is too large."),
});

export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;

export const newBatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Batch name is required.")
    .max(80, "Batch name is too long."),
  course_id: z.string().min(1, "Choose a course."),
  instructor_id: z.string().min(1, "Choose an instructor."),
  start_date: z.string().trim().min(1, "Start date is required."),
  timing: z.string().trim().min(3, "Weekly timing is required."),
  capacity: z.coerce
    .number()
    .int()
    .min(1, "Capacity must be at least 1.")
    .max(200, "Capacity is too large."),
});

export type NewBatchInput = z.infer<typeof newBatchSchema>;

export const recordPaymentSchema = z.object({
  payment_id: z.string().min(1, "Choose a student account."),
  amount_pkr: z.coerce
    .number()
    .positive("Amount must be greater than 0.")
    .max(10_000_000, "Amount is too large."),
});

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(80, "Full name is too long."),
  phone: pakistanPhoneSchema,
  city: z.string().trim().max(80).optional(),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z.string().min(8, "New password must be at least 8 characters."),
    confirm_password: z.string().min(1, "Confirm your new password."),
  })
  .refine((v) => v.new_password === v.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export const announcementSchema = z.object({
  batch_id: z.string().min(1, "Choose a batch."),
  title: z
    .string()
    .trim()
    .min(4, "Title is required.")
    .max(120, "Title is too long."),
  body: z
    .string()
    .trim()
    .min(4, "Message is required.")
    .max(2000, "Message is too long."),
  live_link: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^https:\/\//.test(v), {
      message: "Live-class link must start with https://",
    }),
});

export const directMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a message first.")
    .max(2000, "Message is too long."),
});

export const registerAccountSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(3, "Full name must be at least 3 characters.")
      .max(80, "Full name is too long."),
    email: emailSchema,
    phone: pakistanPhoneSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long."),
    confirm_password: z.string().min(1, "Confirm your password."),
    role: z.enum(["student", "instructor"]),
    note: z.string().trim().max(500, "Note is too long.").optional(),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  })
  .refine(
    (v) =>
      v.role !== "instructor" ||
      (v.note !== undefined && v.note.length >= 10),
    {
      message: "Tell us briefly about your background (at least 10 characters).",
      path: ["note"],
    }
  );

export const registerInstructorSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(80, "Full name is too long."),
  email: emailSchema,
  phone: pakistanPhoneSchema,
});
export type RegisterInstructorInput = z.infer<typeof registerInstructorSchema>;
