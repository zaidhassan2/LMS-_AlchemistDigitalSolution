import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate, paymentStatus } from "../utils/format";

type Db = SupabaseClient;

export interface PaymentDTO {
  id: string;
  receipt_no: string;
  student_id: string;
  batch_id: string;
  instalment_label: string;
  amount_pkr: number;
  paid_pkr: number;
  due_pkr: number;
  due_date: string;
  paid_at?: string;
  status: "Paid" | "Installment plan" | "Pending dues";
}

export function toPaymentDTO(r: Record<string, unknown>): PaymentDTO {
  return {
    id: r.id as string,
    receipt_no: (r.receipt_no as string) ?? "",
    student_id: r.student_id as string,
    batch_id: r.batch_id as string,
    instalment_label: (r.instalment_label as string) ?? "",
    amount_pkr: (r.amount_pkr as number) ?? 0,
    paid_pkr: (r.paid_pkr as number) ?? 0,
    due_pkr: (r.due_pkr as number) ?? 0,
    due_date: displayDate(r.due_date as string),
    paid_at: r.paid_at ? displayDate(r.paid_at as string) : undefined,
    status: paymentStatus(r.status as string) as PaymentDTO["status"],
  };
}

// Admin → all payments; student → own only; instructor → never sees fees.
export async function listPayments(db: Db, role: Role, userId: string): Promise<PaymentDTO[]> {
  if (role === "instructor") return [];
  let q = db.from("payments").select("*").order("created_at", { ascending: false });
  if (role === "student") q = q.eq("student_id", userId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(toPaymentDTO);
}

export async function recordPayment(
  db: Db,
  paymentId: string,
  amountPkr: number
): Promise<PaymentDTO> {
  // Atomic, row-locked update in SQL: prevents lost updates under concurrent
  // requests and rejects overpayment instead of silently clamping.
  const { data, error } = await db.rpc("record_payment", {
    p_payment: paymentId,
    p_amount: amountPkr,
  });
  if (error) {
    const msg = error.message || "";
    if (msg.includes("not found") || error.code === "P0002") throw new HttpError(404, "Payment account not found.");
    if (msg.includes("outstanding") || msg.includes("greater than zero")) throw new HttpError(422, msg);
    if (error.code === "42501") throw new HttpError(403, "Not allowed.");
    throw new HttpError(500, "Could not record payment.");
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new HttpError(404, "Payment account not found.");
  return toPaymentDTO(row as Record<string, unknown>);
}

// Receipt data for PDF generation. Access: admin or the owning student.
export async function getReceiptData(
  db: Db,
  role: Role,
  userId: string,
  paymentId: string
) {
  const { data: p, error } = await db.from("payments").select("*").eq("id", paymentId).single();
  if (error || !p) throw new HttpError(404, "Receipt not found.");
  if (role === "student" && p.student_id !== userId) {
    throw new HttpError(403, "You can only download your own receipts.");
  }
  if (role === "instructor") throw new HttpError(403, "Not allowed.");

  const [{ data: student }, { data: batch }] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", p.student_id).single(),
    db.from("batches").select("name, course_id").eq("id", p.batch_id).single(),
  ]);
  const { data: course } = batch?.course_id
    ? await db.from("courses").select("title").eq("id", batch.course_id).single()
    : { data: null };

  return {
    receipt_no: p.receipt_no,
    student_name: student?.full_name ?? "Student",
    course_title: course?.title ?? "—",
    batch_name: batch?.name ?? "—",
    amount_pkr: p.amount_pkr,
    paid_pkr: p.paid_pkr,
    due_pkr: p.due_pkr,
    paid_at: displayDate(p.paid_at ?? p.created_at),
    status: paymentStatus(p.status),
  };
}
