import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody, parseParams } from "../middleware/auth";
import { listBatchAttendance, markAttendance } from "../services/attendance";
import { attendancePutSchema, batchParams } from "../validation/schemas";

export async function get(req: AuthedRequest, res: Response) {
  const { batchId } = parseParams(batchParams, req.params);
  res.json({ data: await listBatchAttendance(req.db, req.role, req.userId, batchId), error: null });
}

export async function put(req: AuthedRequest, res: Response) {
  const { batchId } = parseParams(batchParams, req.params);
  const input = parseBody(attendancePutSchema, req.body);
  const status = await markAttendance(
    req.db, req.role, req.userId, batchId, input.student_id, input.session_date, input.status
  );
  res.json({ data: { status }, error: null });
}
