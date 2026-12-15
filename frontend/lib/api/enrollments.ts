"use client";

import { apiFetch } from "./client";
import { Scope } from "./scope";

export type CatalogBatch = {
  id: string;
  name: string;
  start_date: string | null;
  timing: string;
  capacity: number;
  seats_left: number;
};

export type CatalogCourse = {
  id: string;
  slug: string;
  title: string;
  category: string;
  tag: string;
  description: string;
  duration_label: string;
  fee_pkr: number;
  instalments_count: number;
  modules_count: number;
  batches: CatalogBatch[];
  enrolled: boolean;
  pending_request: boolean;
};

export type EnrollmentRequest = {
  id: string;
  student_id: string;
  student_name?: string;
  course_id: string;
  course_title?: string;
  batch_id: string;
  batch_name?: string;
  fee_plan: "full" | "installment";
  note: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  rejection_reason: string | null;
  created_at: string;
};

export async function getCatalog(scope: Scope): Promise<CatalogCourse[]> {
  const res = await apiFetch<{ data: CatalogCourse[] }>("/catalog/courses");
  return res.data;
}

export async function createEnrollmentRequest(
  scope: Scope,
  input: { course_id: string; batch_id: string; fee_plan: "full" | "installment"; note?: string }
): Promise<EnrollmentRequest> {
  const res = await apiFetch<{ data: EnrollmentRequest }>("/enrollment-requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function listMyEnrollmentRequests(
  scope: Scope
): Promise<EnrollmentRequest[]> {
  const res = await apiFetch<{ data: EnrollmentRequest[] }>("/enrollment-requests");
  return res.data;
}

export async function cancelEnrollmentRequest(
  scope: Scope,
  id: string
): Promise<EnrollmentRequest> {
  const res = await apiFetch<{ data: EnrollmentRequest }>(
    `/enrollment-requests/${id}/cancel`,
    { method: "POST" }
  );
  return res.data;
}

export async function adminListEnrollmentRequests(
  scope: Scope,
  status: "pending" | "rejected" | "approved"
): Promise<EnrollmentRequest[]> {
  const res = await apiFetch<{ data: EnrollmentRequest[] }>(
    `/admin/enrollment-requests?status=${status}`
  );
  return res.data;
}

export async function adminApproveEnrollmentRequest(
  scope: Scope,
  id: string
): Promise<{ email_sent: boolean }> {
  const res = await apiFetch<{ data: { email_sent: boolean } }>(
    `/admin/enrollment-requests/${id}/approve`,
    { method: "POST" }
  );
  return res.data;
}

export async function adminRejectEnrollmentRequest(
  scope: Scope,
  id: string,
  reason?: string
): Promise<{ email_sent: boolean }> {
  const res = await apiFetch<{ data: { email_sent: boolean } }>(
    `/admin/enrollment-requests/${id}/reject`,
    { method: "POST", body: JSON.stringify({ reason }) }
  );
  return res.data;
}

export async function getPaymentInstructions(scope: Scope): Promise<string> {
  const res = await apiFetch<{ data: { payment_instructions: string } }>(
    "/payment-instructions"
  );
  return res.data.payment_instructions;
}

export async function adminGetPaymentInstructions(
  scope: Scope
): Promise<string> {
  const res = await apiFetch<{ data: { payment_instructions: string } }>(
    "/admin/settings/payment-instructions"
  );
  return res.data.payment_instructions;
}

export async function adminSetPaymentInstructions(
  scope: Scope,
  text: string
): Promise<string> {
  const res = await apiFetch<{ data: { payment_instructions: string } }>(
    "/admin/settings/payment-instructions",
    { method: "PUT", body: JSON.stringify({ payment_instructions: text }) }
  );
  return res.data.payment_instructions;
}
