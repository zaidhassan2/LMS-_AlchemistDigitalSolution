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
  if (reg.status === "rejected") {
    throw new HttpError(409, "This request was rejected — delete it instead.");
  }

  // Unban FIRST: if it fails nothing has changed and the admin can simply
  // retry. ban_duration:"none" is idempotent, so re-approving an already
  // 'approved' row safely re-runs the unban (covers a previous run where the
  // unban succeeded but the status update failed).
  const { error: banErr } = await serviceClient.auth.admin.updateUserById(id, {
    ban_duration: "none",
  });
  if (banErr) {
    console.error("[registrations] unban failed:", banErr.message);
    throw new HttpError(500, "Could not enable sign-in for this account. Try again.");
  }

  if (reg.status === "pending") {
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
    if (upErr) {
      // Unban already succeeded — the row is still pending, so a retry will
      // re-run the (idempotent) unban and then this update.
      throw new HttpError(500, "Account unbanned but approval could not be saved. Try again.");
    }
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
