import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError } from "../middleware/auth";

type Db = SupabaseClient;

export type EnrollFeePlan = "full_paid" | "installment" | "pending";

// Shared enrolment write path — used by admin walk-in registration
// (registerStudent) and mirrored atomically by the SQL function
// approve_enrollment_request for request approvals.
// Creates: enrollment (lessons_total counted), fee_plans row, payments row
// (unpaid unless first_payment_pkr > 0), and increments batch.student_count.
export async function createEnrollmentWithFee(
  db: Db,
  opts: {
    student_id: string;
    batch_id: string;
    course_id: string;
    fee_plan: EnrollFeePlan;
    instalments_count: number;
    course_fee_pkr: number;
    batch_student_count: number;
    first_payment_pkr?: number;
    payment_label?: string;
    due_days?: number;
  }
): Promise<void> {
  const { count: lessonCount } = await db
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("course_id", opts.course_id);

  const { error: enrErr } = await db.from("enrollments").insert({
    student_id: opts.student_id,
    batch_id: opts.batch_id,
    course_id: opts.course_id,
    level: "beginner",
    lessons_total: lessonCount ?? 0,
    fee_plan: opts.fee_plan,
  });
  if (enrErr) throw new HttpError(500, "Could not enrol the student.");

  await db
    .from("batches")
    .update({ student_count: opts.batch_student_count + 1 })
    .eq("id", opts.batch_id);

  const totalFee = opts.course_fee_pkr;
  const paidFirst = Math.min(opts.first_payment_pkr ?? 0, totalFee);
  const due = Math.max(0, totalFee - paidFirst);
  const dueDate = new Date(
    Date.now() + (opts.due_days ?? 30) * 864e5
  )
    .toISOString()
    .slice(0, 10);
  const { error: payErr } = await db.from("payments").insert({
    student_id: opts.student_id,
    batch_id: opts.batch_id,
    instalment_label:
      opts.payment_label ??
      (opts.fee_plan === "installment"
        ? `Instalment plan (${opts.instalments_count}x)`
        : "Full fee"),
    amount_pkr: totalFee,
    paid_pkr: paidFirst,
    due_pkr: due,
    due_date: dueDate,
    paid_at: paidFirst > 0 ? new Date().toISOString() : null,
    status:
      due === 0
        ? "paid"
        : opts.fee_plan === "pending"
        ? "pending_dues"
        : "installment_plan",
  });
  if (payErr) throw new HttpError(500, "Could not record the fee plan.");

  const { error: planErr } = await db.from("fee_plans").insert({
    student_id: opts.student_id,
    batch_id: opts.batch_id,
    course_id: opts.course_id,
    plan: opts.fee_plan,
    total_pkr: totalFee,
    instalments_count: opts.instalments_count,
  });
  if (planErr) throw new HttpError(500, "Could not record the fee plan.");
}
