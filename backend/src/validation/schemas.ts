import { z } from "zod";

// Mirrors /lib/validation/* in the frontend — keep in sync. The same shapes
// will move to a shared package later; for now the API validates independently.

export const pakistanPhone = z
  .string()
  .trim()
  .regex(/^(\+92|0)?3\d{2}[\s-]?\d{7}$/, "Enter a valid Pakistani mobile number (03XXXXXXXXX).");

export const emailSchema = z.string().trim().email("Enter a valid email address.").max(120);

export const uuid = z.string().uuid("Invalid id.");

export const registerStudentSchema = z.object({
  full_name: z.string().trim().min(3, "Full name must be at least 3 characters.").max(80),
  email: emailSchema,
  phone: pakistanPhone,
  course_id: uuid,
  batch_id: uuid,
  fee_plan: z.enum(["full", "installment", "pending"]),
  instalments_count: z.coerce.number().int().min(1).max(12),
  first_payment_pkr: z.coerce.number().positive().max(10_000_000),
});
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;

// Public self-registration — STUDENTS ONLY. No role field is accepted;
// sending one is rejected. Admin accounts are never self-registered, and
// instructors are created by admins via /auth/register-instructor.
// Public self-registration — student OR instructor, always created 'pending'
// and banned until an admin approves. "admin" is never allowed. Instructors
// must include a short note (10–500 chars); students may add one optionally.
export const registerPublicSchema = z
  .object({
    full_name: z.string().trim().min(3, "Full name must be at least 3 characters.").max(80),
    email: emailSchema,
    phone: pakistanPhone,
    password: z.string().min(8, "Password must be at least 8 characters.").max(72),
    role: z.enum(["student", "instructor"], {
      message: "Choose Student or Instructor.",
    }),
    note: z.string().trim().max(500, "Note is too long.").optional(),
  })
  .strict()
  .refine(
    (v) => v.role !== "instructor" || (v.note !== undefined && v.note.length >= 10),
    { message: "Tell us briefly about your background (at least 10 characters).", path: ["note"] }
  );
export type RegisterPublicInput = z.infer<typeof registerPublicSchema>;

// Admin-created instructor account (temporary password returned once).
export const registerInstructorSchema = z.object({
  full_name: z.string().trim().min(3, "Full name must be at least 3 characters.").max(80),
  email: emailSchema,
  phone: pakistanPhone,
});
export type RegisterInstructorInput = z.infer<typeof registerInstructorSchema>;

export const newBatchSchema = z.object({
  name: z.string().trim().min(3).max(80),
  course_id: uuid,
  instructor_id: uuid,
  start_date: z.string().trim().min(1),
  timing: z.string().trim().min(3).max(120),
  capacity: z.coerce.number().int().min(1).max(200),
});
export type NewBatchInput = z.infer<typeof newBatchSchema>;

export const recordPaymentSchema = z.object({
  payment_id: uuid,
  amount_pkr: z.coerce.number().positive().max(10_000_000),
});

export const paymentRequestSchema = z.object({
  payment_id: uuid,
  amount_pkr: z.coerce.number().int().positive().max(10_000_000),
  note: z.string().trim().max(500).optional(),
  reference: z.string().trim().min(3, "Enter the transaction/reference id.").max(80),
});

export const enrollmentRequestSchema = z.object({
  course_id: uuid,
  batch_id: uuid,
  fee_plan: z.enum(["full", "installment"]),
  note: z.string().trim().max(300).optional(),
});
export type EnrollmentRequestInput = z.infer<typeof enrollmentRequestSchema>;

export const rejectEnrollmentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const paymentInstructionsSchema = z.object({
  payment_instructions: z.string().max(1000, "Payment instructions are too long."),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(3).max(80),
  phone: pakistanPhone,
  city: z.string().trim().max(80).optional(),
});

export const assignRosterSchema = z.object({ student_id: uuid });
export const rosterParams = z.object({ batchId: uuid, studentId: uuid });
export const batchParams = z.object({ batchId: uuid });
export const idParams = z.object({ id: uuid });

export const attendancePutSchema = z.object({
  student_id: uuid,
  session_date: z.string().trim().min(8).max(10), // ISO date or "14 Dec 2026"
  status: z.enum(["present", "late", "absent", "unmarked"]),
});

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
