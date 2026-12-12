import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody, parseParams } from "../middleware/auth";
import {
  listBatches, createBatch, listBatchRoster, assignStudentToBatch, removeStudentFromBatch,
  listEnrollments, listScheduleEvents,
} from "../services/batches";
import { newBatchSchema, assignRosterSchema, rosterParams } from "../validation/schemas";

export async function batches(req: AuthedRequest, res: Response) {
  res.json({ data: await listBatches(req.db, req.role, req.userId), error: null });
}

export async function create(req: AuthedRequest, res: Response) {
  const input = parseBody(newBatchSchema, req.body);
  res.status(201).json({ data: await createBatch(req.db, input), error: null });
}

export async function roster(req: AuthedRequest, res: Response) {
  const { batchId } = parseParams(rosterParams.pick({ batchId: true }), req.params);
  res.json({ data: await listBatchRoster(req.db, req.role, req.userId, batchId), error: null });
}

export async function addToRoster(req: AuthedRequest, res: Response) {
  const { batchId } = parseParams(rosterParams.pick({ batchId: true }), req.params);
  const { student_id } = parseBody(assignRosterSchema, req.body);
  await assignStudentToBatch(req.db, batchId, student_id);
  res.json({ data: { ok: true }, error: null });
}

export async function removeFromRoster(req: AuthedRequest, res: Response) {
  const { batchId, studentId } = parseParams(rosterParams, req.params);
  await removeStudentFromBatch(req.db, batchId, studentId);
  res.json({ data: { ok: true }, error: null });
}

export async function enrollments(req: AuthedRequest, res: Response) {
  res.json({ data: await listEnrollments(req.db), error: null });
}

export async function schedule(req: AuthedRequest, res: Response) {
  res.json({ data: await listScheduleEvents(req.db), error: null });
}
