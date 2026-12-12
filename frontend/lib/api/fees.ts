import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Payment } from "@/lib/types";

export async function listPayments(scope: Scope): Promise<Payment[]> {
  if (isSupabaseConfigured()) {
    // Instructors never see fee data (endpoint is admin|student only).
    if (scope.role === "instructor") return [];
    const res = await apiFetch<{ data: Payment[] }>("/payments");
    return res.data;
  }
  await apiDelay();
  if (scope.role === "admin") return [...db.payments];
  if (scope.role === "instructor") {
    // Instructors never see fee data.
    return [];
  }
  return db.payments.filter((p) => p.student_id === scope.userId);
}

export async function recordPayment(
  scope: Scope,
  paymentId: string,
  amountPkr: number
): Promise<Payment> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Payment }>("/payments/record", {
      method: "POST",
      body: JSON.stringify({ payment_id: paymentId, amount_pkr: amountPkr }),
    });
    return res.data;
  }
  await apiDelay(400);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) throw new Error("Payment account not found.");
  const applied = Math.min(payment.due_pkr, amountPkr);
  payment.paid_pkr += applied;
  payment.due_pkr = Math.max(0, payment.due_pkr - applied);
  payment.paid_at = "11 Dec 2026";
  payment.status = payment.due_pkr === 0 ? "Paid" : "Installment plan";
  return { ...payment };
}

export async function pendingDuesTotal(scope: Scope): Promise<number> {
  const payments = await listPayments(scope);
  return payments.reduce((sum, p) => sum + p.due_pkr, 0);
}
