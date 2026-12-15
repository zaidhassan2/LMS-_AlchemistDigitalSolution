import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody, parseParams } from "../middleware/auth";
import {
  studentCatalog,
  createEnrollmentRequest,
  listMyEnrollmentRequests,
  cancelEnrollmentRequest,
  listEnrollmentRequests,
  approveEnrollmentRequest,
  rejectEnrollmentRequest,
  getEnrollmentRequestForEmail,
  getPaymentInstructions,
  setPaymentInstructions,
} from "../services/enrollmentRequests";
import { sendEnrollmentEmail } from "../services/mailer";
import {
  enrollmentRequestSchema,
  rejectEnrollmentSchema,
  paymentInstructionsSchema,
  idParams,
} from "../validation/schemas";

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ data, error: null });

// ── Student: catalog + own requests ────────────────────────────────────────
export async function catalog(req: AuthedRequest, res: Response) {
  ok(res, await studentCatalog(req.db, req.userId));
}

export async function createRequest(req: AuthedRequest, res: Response) {
  const input = parseBody(enrollmentRequestSchema, req.body);
  ok(res, await createEnrollmentRequest(req.db, req.userId, input), 201);
}

export async function myRequests(req: AuthedRequest, res: Response) {
  ok(res, await listMyEnrollmentRequests(req.db, req.userId));
}

export async function cancelRequest(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  ok(res, await cancelEnrollmentRequest(req.db, req.userId, id));
}

// ── Admin review ───────────────────────────────────────────────────────────
export async function adminList(req: AuthedRequest, res: Response) {
  const status = (["pending", "rejected", "approved", "all"] as const).includes(
    req.query.status as never
  )
    ? (req.query.status as "pending" | "rejected" | "approved" | "all")
    : "pending";
  ok(res, await listEnrollmentRequests(req.db, status));
}

export async function adminApprove(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  await approveEnrollmentRequest(id, req.userId);
  const info = await getEnrollmentRequestForEmail(id);
  const mail = info?.email
    ? await sendEnrollmentEmail({
        kind: "enrollment_approved",
        to: info.email,
        name: info.name,
        courseTitle: info.course_title,
        batchName: info.batch_name,
        feePlan: info.fee_plan,
      })
    : { email_sent: false };
  res.json({ data: { email_sent: mail.email_sent }, error: null });
}

export async function adminReject(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  const { reason } = parseBody(rejectEnrollmentSchema, req.body ?? {});
  await rejectEnrollmentRequest(req.db, id, req.userId, reason);
  const info = await getEnrollmentRequestForEmail(id);
  const mail = info?.email
    ? await sendEnrollmentEmail({
        kind: "enrollment_rejected",
        to: info.email,
        name: info.name,
        courseTitle: info.course_title,
        batchName: info.batch_name,
        feePlan: info.fee_plan,
        reason,
      })
    : { email_sent: false };
  res.json({ data: { email_sent: mail.email_sent }, error: null });
}

// ── Payment instructions ───────────────────────────────────────────────────
export async function getInstructions(req: AuthedRequest, res: Response) {
  ok(res, { payment_instructions: await getPaymentInstructions(req.db) });
}

export async function putInstructions(req: AuthedRequest, res: Response) {
  const { payment_instructions } = parseBody(paymentInstructionsSchema, req.body);
  ok(res, {
    payment_instructions: await setPaymentInstructions(
      req.db, req.userId, payment_instructions.trim()
    ),
  });
}
