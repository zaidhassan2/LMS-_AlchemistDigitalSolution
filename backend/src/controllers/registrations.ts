import { Response } from "express";
import { z } from "zod";
import type { AuthedRequest } from "../middleware/auth";
import { HttpError, parseBody, parseParams, parseQuery } from "../middleware/auth";
import { serviceClient } from "../lib/supabase";
import { sendRegistrationEmail } from "../services/mailer";
import { uuid } from "../validation/schemas";

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ data, error: null });

// Admin review of public registration requests. All routes are admin-only
// (enforced in routes). Privileged writes go through the service client so
// the approval columns never depend on RLS column grants.

const listQuerySchema = z.object({
  status: z.enum(["pending", "rejected"]).default("pending"),
});

const idParams = z.object({ id: uuid });
const rejectSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

type RegRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  signup_note: string;
  rejection_reason: string | null;
  created_at: string;
};

async function loadRegistration(id: string): Promise<RegRow> {
  const { data, error } = await serviceClient
    .from("profiles")
    .select("id, full_name, email, phone, role, status, signup_note, rejection_reason, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new HttpError(500, "Could not load the registration.");
  if (!data) throw new HttpError(404, "Registration not found.");
  return data as RegRow;
}

export async function list(req: AuthedRequest, res: Response) {
  const { status } = parseQuery(listQuerySchema, req.query);
  const { data, error } = await req.db
    .from("profiles")
    .select("id, full_name, email, phone, role, status, signup_note, rejection_reason, created_at")
    .eq("status", status)
    .order("created_at", { ascending: true });
  if (error) throw new HttpError(500, "Could not load registrations.");
  ok(res, data ?? []);
}

export async function approve(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  if (id === req.userId) throw new HttpError(400, "You cannot review your own account.");
  const reg = await loadRegistration(id);
  if (reg.status !== "pending") {
    throw new HttpError(409, `This request is already ${reg.status}.`);
  }

  const { error: upErr } = await serviceClient
    .from("profiles")
    .update({
      status: "approved",
      reviewed_by: req.userId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq("id", id)
    .eq("status", "pending"); // idempotent: only a still-pending row changes
  if (upErr) throw new HttpError(500, "Could not approve the registration.");

  // Unban so the user can actually sign in.
  const { error: banErr } = await serviceClient.auth.admin.updateUserById(id, {
    ban_duration: "none",
  });
  if (banErr) {
    console.error("[registrations] unban failed:", banErr.message);
    throw new HttpError(500, "Account approved but sign-in could not be enabled. Try again.");
  }

  const mail = await sendRegistrationEmail({
    kind: "approved",
    to: reg.email,
    name: reg.full_name,
    role: reg.role,
  });
  console.log(`[registrations] approved ${id} (email_sent=${mail.email_sent})`);
  ok(res, { email_sent: mail.email_sent });
}

export async function reject(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  if (id === req.userId) throw new HttpError(400, "You cannot review your own account.");
  const { reason } = parseBody(rejectSchema, req.body ?? {});
  const reg = await loadRegistration(id);
  if (reg.status !== "pending") {
    throw new HttpError(409, `This request is already ${reg.status}.`);
  }

  // Stays banned — only the status/reason change.
  const { error: upErr } = await serviceClient
    .from("profiles")
    .update({
      status: "rejected",
      rejection_reason: reason ?? null,
      reviewed_by: req.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending");
  if (upErr) throw new HttpError(500, "Could not reject the registration.");

  const mail = await sendRegistrationEmail({
    kind: "rejected",
    to: reg.email,
    name: reg.full_name,
    role: reg.role,
    reason,
  });
  console.log(`[registrations] rejected ${id} (email_sent=${mail.email_sent})`);
  ok(res, { email_sent: mail.email_sent });
}

export async function remove(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  if (id === req.userId) throw new HttpError(400, "You cannot delete your own account.");
  const reg = await loadRegistration(id);
  if (reg.status !== "rejected") {
    throw new HttpError(409, "Only rejected requests can be deleted.");
  }
  // profiles.id cascades on auth.users delete.
  const { error } = await serviceClient.auth.admin.deleteUser(id);
  if (error) throw new HttpError(500, "Could not delete the account.");
  console.log(`[registrations] deleted ${id}`);
  ok(res, { deleted: true });
}
