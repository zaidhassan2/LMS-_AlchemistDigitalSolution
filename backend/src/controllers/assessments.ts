import { Request, Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { HttpError, parseBody, parseParams } from "../middleware/auth";
import * as svc from "../services/assessments";
import {
  assignmentCreateSchema, gradeSchema, submissionBodySchema, quizAttemptSchema,
  assignmentIdParams, submissionIdParams, certificateIdParams,
} from "../validation/assessments";
import { pdfResponse } from "../utils/pdf";
import { buildCertificatePdf } from "../utils/certPdf";
import { getCertificatePdfData, listCertificates, verifyPublicCertificate } from "../services/certificates";
import { randomUUID } from "crypto";

const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ data, error: null });

// ── Assignments ───────────────────────────────────────────────────────────
export async function listAssignments(req: AuthedRequest, res: Response) {
  ok(res, await svc.listAssignments(req.db, req.role, req.userId));
}
export async function createAssignment(req: AuthedRequest, res: Response) {
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  const input = parseBody(assignmentCreateSchema, req.body);
  ok(res, await svc.createAssignment(req.db, req.role, req.userId, input), 201);
}
export async function deleteAssignment(req: AuthedRequest, res: Response) {
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  const { assignmentId } = parseParams(assignmentIdParams, req.params);
  await svc.deleteAssignment(req.db, req.role, req.userId, assignmentId);
  ok(res, { ok: true });
}
export async function listQuestions(req: AuthedRequest, res: Response) {
  const { assignmentId } = parseParams(assignmentIdParams, req.params);
  ok(res, await svc.listQuizQuestions(req.db, req.role, req.userId, assignmentId));
}

// ── Quiz attempt ──────────────────────────────────────────────────────────
export async function quizAttempt(req: AuthedRequest, res: Response) {
  if (req.role !== "student") throw new HttpError(403, "Forbidden");
  const { assignmentId } = parseParams(assignmentIdParams, req.params);
  const input = parseBody(quizAttemptSchema, req.body);
  ok(res, await svc.submitQuizAttempt(req.db, req.userId, assignmentId, input.answers, input.elapsed_seconds));
}

// ── Submissions ───────────────────────────────────────────────────────────
export async function listSubmissions(req: AuthedRequest, res: Response) {
  ok(res, await svc.listSubmissions(req.db, req.role, req.userId));
}

export async function submit(req: AuthedRequest, res: Response) {
  if (req.role !== "student") throw new HttpError(403, "Forbidden");
  const { assignment_id, github_url } = parseBody(submissionBodySchema, req.body);
  const file = (req as unknown as { file?: Express.Multer.File }).file;
  let filePath: string | null = null;
  let fileName: string | null = null;
  if (file) {
    const { putObject, sanitizeFilename } = await import("../services/storage");
    const { ext } = sanitizeFilename(file.originalname);
    filePath = `${req.userId}/${randomUUID()}${ext}`;
    fileName = file.originalname.slice(0, 200);
    await putObject(req.db, "submissions", filePath, file.buffer, file.mimetype);
  }
  try {
    ok(res, await svc.submitAssignment(req.db, req.userId, assignment_id, {
      github_url, file_path: filePath, file_name: fileName,
    }), 201);
  } catch (e) {
    // The assignment can reject the submission (wrong type, quiz, duplicate,
    // unenrolled) after the file is stored. Roll the upload back.
    if (filePath) {
      const { removeObject } = await import("../services/storage");
      await removeObject(req.db, "submissions", filePath).catch(() => undefined);
    }
    throw e;
  }
}

export async function grade(req: AuthedRequest, res: Response) {
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  const { submissionId } = parseParams(submissionIdParams, req.params);
  const input = parseBody(gradeSchema, req.body);
  ok(res, await svc.gradeSubmission(req.db, req.role, req.userId, submissionId, input.score, input.feedback));
}

export async function submissionFile(req: AuthedRequest, res: Response) {
  const { submissionId } = parseParams(submissionIdParams, req.params);
  ok(res, await svc.submissionFileUrl(req.db, req.role, req.userId, submissionId));
}

// ── Certificates ──────────────────────────────────────────────────────────
export async function myCertificates(req: AuthedRequest, res: Response) {
  ok(res, await listCertificates(req.db, req.role, req.userId));
}

export async function certificatePdf(req: AuthedRequest, res: Response) {
  const { certificateId } = parseParams(certificateIdParams, req.params);
  const data = await getCertificatePdfData(req.db, req.role, req.userId, certificateId);
  const pdf = await buildCertificatePdf(data);
  pdfResponse(pdf, `certificate-${data.certificate_code}.pdf`, res);
}

// Public verify — no auth; strict rate limit applied at route level.
export async function publicVerify(req: Request, res: Response) {
  const id = String(req.params.certificateId ?? "");
  res.json({ data: await verifyPublicCertificate(id), error: null });
}
