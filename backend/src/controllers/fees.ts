import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody, parseParams } from "../middleware/auth";
import {
  listPayments, recordPayment, getReceiptData,
  listPaymentRequests, createPaymentRequest,
  approvePaymentRequest, declinePaymentRequest,
} from "../services/payments";
import { buildReceiptPdf, pdfResponse } from "../utils/pdf";
import { recordPaymentSchema, paymentRequestSchema, idParams } from "../validation/schemas";

export async function list(req: AuthedRequest, res: Response) {
  res.json({ data: await listPayments(req.db, req.role, req.userId), error: null });
}

export async function record(req: AuthedRequest, res: Response) {
  const { payment_id, amount_pkr } = parseBody(recordPaymentSchema, req.body);
  res.json({ data: await recordPayment(req.db, payment_id, amount_pkr), error: null });
}

export async function receiptPdf(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  const data = await getReceiptData(req.db, req.role, req.userId, id);
  const pdf = await buildReceiptPdf(data);
  pdfResponse(pdf, `receipt-${data.receipt_no}.pdf`, res);
}

// ── Payment requests (student submits → admin approves/declines) ────────────
export async function listRequests(req: AuthedRequest, res: Response) {
  res.json({ data: await listPaymentRequests(req.db, req.role, req.userId), error: null });
}
export async function createRequest(req: AuthedRequest, res: Response) {
  const input = parseBody(paymentRequestSchema, req.body);
  res.status(201).json({ data: await createPaymentRequest(req.db, req.userId, input), error: null });
}
export async function approveRequest(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  res.json({ data: await approvePaymentRequest(req.db, id, req.userId), error: null });
}
export async function declineRequest(req: AuthedRequest, res: Response) {
  const { id } = parseParams(idParams, req.params);
  res.json({ data: await declinePaymentRequest(req.db, id, req.userId), error: null });
}
