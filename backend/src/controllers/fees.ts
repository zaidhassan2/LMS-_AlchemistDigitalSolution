import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody, parseParams } from "../middleware/auth";
import { listPayments, recordPayment, getReceiptData } from "../services/payments";
import { buildReceiptPdf, pdfResponse } from "../utils/pdf";
import { recordPaymentSchema, idParams } from "../validation/schemas";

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
