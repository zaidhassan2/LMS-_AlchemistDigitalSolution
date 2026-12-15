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

// ---------------------------------------------------------------------------
// Payment requests — student submits, admin approves/declines.
// ---------------------------------------------------------------------------
export interface PaymentRequestDTO {
  id: string;
  payment_id: string;
  student_id: string;
  student_name?: string;
  receipt_no?: string;
  instalment_label?: string;
  amount_pkr: number;
  note: string;
  reference?: string;
  status: "pending" | "approved" | "declined";
  created_at: string;
  reviewed_at?: string;
}

function toPaymentRequestDTO(r: Record<string, unknown>): PaymentRequestDTO {
  return {
    id: r.id as string,
    payment_id: r.payment_id as string,
    student_id: r.student_id as string,
    student_name: (r.student_name as string) ?? undefined,
    receipt_no: (r.receipt_no as string) ?? undefined,
    instalment_label: (r.instalment_label as string) ?? undefined,
    amount_pkr: r.amount_pkr as number,
    note: (r.note as string) ?? "",
    reference: (r.reference as string) ?? undefined,
    status: r.status as PaymentRequestDTO["status"],
    created_at: displayDate(r.created_at as string),
    reviewed_at: r.reviewed_at ? displayDate(r.reviewed_at as string) : undefined,
  };
}

export async function listPaymentRequests(
  db: Db, role: Role, userId: string
): Promise<PaymentRequestDTO[]> {
  let q = db.from("payment_requests").select("*").order("created_at", { ascending: false });
  if (role === "student") q = q.eq("student_id", userId);
  const { data, error } = await q;
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) return [];

  const studentIds = Array.from(new Set(rows.map((r) => r.student_id as string)));
  const paymentIds = Array.from(new Set(rows.map((r) => r.payment_id as string)));
  const [{ data: profs }, { data: pays }] = await Promise.all([
    db.from("profiles").select("id, full_name").in("id", studentIds),
    db.from("payments").select("id, receipt_no, instalment_label").in("id", paymentIds),
  ]);
  const nameById = new Map((profs ?? []).map((p) => [p.id, p.full_name as string]));
  const payById = new Map((pays ?? []).map((p) => [p.id, p as Record<string, unknown>]));

  return rows.map((r) => {
    const pay = payById.get(r.payment_id as string);
    return toPaymentRequestDTO({
      ...r,
      student_name: nameById.get(r.student_id as string),
      receipt_no: pay?.receipt_no,
      instalment_label: pay?.instalment_label,
    });
  });
}

export async function createPaymentRequest(
  db: Db, userId: string,
  input: { payment_id: string; amount_pkr: number; note?: string; reference?: string }
): Promise<PaymentRequestDTO> {
  // The payment account must belong to the student and have enough due.
  const { data: p } = await db.from("payments")
    .select("id, student_id, due_pkr").eq("id", input.payment_id).maybeSingle();
  if (!p || p.student_id !== userId) throw new HttpError(404, "Payment account not found.");
  if ((p.due_pkr as number) <= 0) throw new HttpError(422, "This account has no outstanding dues.");
  if (input.amount_pkr > (p.due_pkr as number)) {
    throw new HttpError(422, `Amount cannot exceed the outstanding due of ${p.due_pkr}.`);
  }
  const { data, error } = await db.from("payment_requests").insert({
    payment_id: input.payment_id,
    student_id: userId,
    amount_pkr: input.amount_pkr,
    note: (input.note ?? "").trim(),
    reference: (input.reference ?? "").trim(),
  }).select().single();
  if (error) throw new HttpError(500, "Could not submit payment request.");
  const { data: prof } = await db.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  const { data: pay } = await db.from("payments").select("receipt_no, instalment_label").eq("id", input.payment_id).maybeSingle();
  return toPaymentRequestDTO({
    ...data,
    student_name: prof?.full_name,
    receipt_no: pay?.receipt_no,
    instalment_label: pay?.instalment_label,
  });
}

async function getPendingRequest(db: Db, requestId: string) {
  const { data, error } = await db.from("payment_requests")
    .select("*").eq("id", requestId).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Payment request not found.");
  if (data.status !== "pending") throw new HttpError(409, "This request was already reviewed.");
  return data;
}

// Approve = atomically record the payment, then mark the request reviewed.
// The payment write goes through the caller's client so record_payment's
// admin check still applies.
export async function approvePaymentRequest(
  db: Db, requestId: string, adminId: string
): Promise<PaymentRequestDTO> {
  const req = await getPendingRequest(db, requestId);
  await recordPayment(db, req.payment_id as string, req.amount_pkr as number);
  const { error } = await db.from("payment_requests").update({
    status: "approved",
    reviewed_at: new Date().toISOString(),
    reviewed_by: adminId,
  }).eq("id", requestId);
  if (error) throw new HttpError(500, "Payment recorded but request update failed.");
  return listPaymentRequests(db, "admin", adminId)
    .then((rows) => rows.find((r) => r.id === requestId)!)
    .catch(() => toPaymentRequestDTO({ ...req, status: "approved" }));
}

export async function declinePaymentRequest(
  db: Db, requestId: string, adminId: string
): Promise<PaymentRequestDTO> {
  const req = await getPendingRequest(db, requestId);
  const { error } = await db.from("payment_requests").update({
    status: "declined",
    reviewed_at: new Date().toISOString(),
    reviewed_by: adminId,
  }).eq("id", requestId);
  if (error) throw new HttpError(500, "Could not decline request.");
  return toPaymentRequestDTO({ ...req, status: "declined" });
}
