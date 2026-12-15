import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Payment, PaymentRequest } from "@/lib/types";

export async function listPayments(scope: Scope): Promise<Payment[]> {
  // Instructors never see fee data (endpoint is admin|student only).
  if (scope.role === "instructor") return [];
  const res = await apiFetch<{ data: Payment[] }>("/payments");
  return res.data;
}

export async function recordPayment(
  scope: Scope,
  paymentId: string,
  amountPkr: number
): Promise<Payment> {
  const res = await apiFetch<{ data: Payment }>("/payments/record", {
    method: "POST",
    body: JSON.stringify({ payment_id: paymentId, amount_pkr: amountPkr }),
  });
  return res.data;
}

export async function pendingDuesTotal(scope: Scope): Promise<number> {
  const payments = await listPayments(scope);
  return payments.reduce((sum, p) => sum + p.due_pkr, 0);
}

// ── Payment requests: student submits → admin approves/declines ────────────
export async function listPaymentRequests(scope: Scope): Promise<PaymentRequest[]> {
  if (scope.role === "instructor") return [];
  const res = await apiFetch<{ data: PaymentRequest[] }>("/payment-requests");
  return res.data;
}

export async function createPaymentRequest(
  scope: Scope,
  input: { payment_id: string; amount_pkr: number; note?: string; reference: string }
): Promise<PaymentRequest> {
  const res = await apiFetch<{ data: PaymentRequest }>("/payment-requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function reviewPaymentRequest(
  scope: Scope,
  requestId: string,
  action: "approve" | "decline"
): Promise<PaymentRequest> {
  const res = await apiFetch<{ data: PaymentRequest }>(
    `/payment-requests/${requestId}/${action}`,
    { method: "POST" }
  );
  return res.data;
}
