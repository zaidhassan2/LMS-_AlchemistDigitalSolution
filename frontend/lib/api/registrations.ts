"use client";

import { apiFetch } from "./client";
import { Scope } from "./scope";

export type RegistrationRequest = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: "admin" | "instructor" | "student";
  status: "pending" | "approved" | "rejected";
  signup_note: string;
  rejection_reason: string | null;
  created_at: string;
};

export async function listRegistrations(
  scope: Scope,
  status: "pending" | "rejected"
): Promise<RegistrationRequest[]> {
  const res = await apiFetch<{ data: RegistrationRequest[] }>(
    `/admin/registrations?status=${status}`
  );
  return res.data;
}

export async function approveRegistration(
  scope: Scope,
  id: string
): Promise<{ email_sent: boolean }> {
  const res = await apiFetch<{ data: { email_sent: boolean } }>(
    `/admin/registrations/${id}/approve`,
    { method: "POST" }
  );
  return res.data;
}

export async function rejectRegistration(
  scope: Scope,
  id: string,
  reason?: string
): Promise<{ email_sent: boolean }> {
  const res = await apiFetch<{ data: { email_sent: boolean } }>(
    `/admin/registrations/${id}/reject`,
    { method: "POST", body: JSON.stringify({ reason }) }
  );
  return res.data;
}

export async function deleteRegistration(
  scope: Scope,
  id: string
): Promise<void> {
  await apiFetch(`/admin/registrations/${id}`, { method: "DELETE" });
}
