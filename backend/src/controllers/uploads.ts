import { Response } from "express";
import { randomUUID } from "crypto";
import { z } from "zod";
import type { AuthedRequest } from "../middleware/auth";
import { HttpError, parseBody } from "../middleware/auth";
import { config } from "../config";
import { serviceClient } from "../lib/supabase";
import * as contentSvc from "../services/content";
import * as assessSvc from "../services/assessments";
import {
  checkFileRule,
  type UploadKind,
} from "../middleware/upload";
import { objectExists, sanitizeFilename, type Bucket } from "../services/storage";
import { uuid } from "../validation/schemas";

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ data, error: null });

// Direct-to-Storage uploads. Vercel rejects request bodies over ~4.5 MB, so
// large files (lesson videos, resources, assignment submissions) must NOT
// pass through Express. Flow:
//   1. POST /uploads/sign    → backend authorizes + returns a Supabase
//      createSignedUploadUrl; the browser uploads straight to Storage.
//   2. POST /uploads/confirm → backend verifies the object exists, then
//      writes the storage path to the DB (same rules as the old multipart
//      endpoints, which remain for local STORAGE_MODE=local dev).

const KIND_BUCKET: Record<Exclude<UploadKind, "image">, Bucket> = {
  video: "lesson-videos",
  resource: "lesson-resources",
  submission: "submissions",
};

const signSchema = z.object({
  kind: z.enum(["video", "resource", "submission"]),
  file_name: z.string().trim().min(1).max(200),
  file_size: z.coerce.number().int().positive().max(60 * 1024 * 1024),
  mime_type: z.string().trim().min(3).max(120),
  lesson_id: uuid.optional(),
  assignment_id: uuid.optional(),
  label: z.string().trim().max(120).optional(),
});

const confirmSchema = z.object({
  kind: z.enum(["video", "resource", "submission"]),
  bucket: z.string().trim().min(1).max(60),
  path: z.string().trim().min(1).max(300),
  file_name: z.string().trim().min(1).max(200),
  file_size: z.coerce.number().int().positive().max(60 * 1024 * 1024),
  mime_type: z.string().trim().min(3).max(120),
  lesson_id: uuid.optional(),
  assignment_id: uuid.optional(),
  label: z.string().trim().max(120).optional(),
  github_url: z.string().trim().max(300).optional(),
});

type SignInput = z.infer<typeof signSchema>;

// Path layout mirrors the old multipart controllers exactly. Storage RLS
// requires submissions under the uploader's own id prefix and lesson files
// under the lesson id prefix.
function objectPathFor(input: SignInput, userId: string, ext: string): string {
  if (input.kind === "submission") {
    return `${userId}/${randomUUID()}${ext}`;
  }
  return `${input.lesson_id}/${randomUUID()}${ext}`;
}

// Same authorization the multipart endpoints enforced, run BEFORE a signed
// URL is minted so unauthorized users can never upload.
async function assertUploadAllowed(req: AuthedRequest, input: SignInput) {
  if (input.kind === "submission") {
    if (req.role !== "student") throw new HttpError(403, "Forbidden");
    if (!input.assignment_id) throw new HttpError(400, "assignment_id is required.");
    // submitAssignment performs the real checks (kind, enrollment, type,
    // duplicate) — we only need the assignment to exist for path scoping.
    return;
  }
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  if (!input.lesson_id) throw new HttpError(400, "lesson_id is required.");
  // Ownership check: instructor must own the course; admin always allowed.
  await contentSvc.getLessonForStudent(req.db, req.role, req.userId, input.lesson_id);
}

export async function sign(req: AuthedRequest, res: Response) {
  const input = parseBody(signSchema, req.body);
  const check = checkFileRule(input.kind as UploadKind, {
    name: input.file_name,
    size: input.file_size,
    type: input.mime_type,
  });
  if (!check.ok) throw new HttpError(422, check.error);
  await assertUploadAllowed(req, input);

  if (config.storageMode !== "supabase") {
    // Local dev storage has no signed-upload endpoint — the client falls
    // back to the legacy multipart routes.
    ok(res, { mode: "proxy" });
    return;
  }

  const bucket = KIND_BUCKET[input.kind];
  const { ext } = sanitizeFilename(input.file_name);
  const path = objectPathFor(input, req.userId, ext);
  const { data, error } = await serviceClient.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (error || !data) {
    throw new HttpError(500, "Could not create upload URL.");
  }
  ok(res, {
    mode: "signed",
    bucket,
    path,
    upload_url: data.signedUrl,
    token: data.token,
  });
}

export async function confirm(req: AuthedRequest, res: Response) {
  const input = parseBody(confirmSchema, req.body);
  const check = checkFileRule(input.kind as UploadKind, {
    name: input.file_name,
    size: input.file_size,
    type: input.mime_type,
  });
  if (!check.ok) throw new HttpError(422, check.error);
  await assertUploadAllowed(req, input);

  if (config.storageMode !== "supabase") {
    throw new HttpError(400, "Direct uploads require STORAGE_MODE=supabase.");
  }

  // The client claims a bucket/path — it must match what /sign issued for
  // this kind, and the object must actually exist in Storage.
  const expectedBucket = KIND_BUCKET[input.kind];
  if (input.bucket !== expectedBucket) {
    throw new HttpError(400, "Bucket does not match the upload kind.");
  }
  const exists = await objectExists(expectedBucket, input.path);
  if (!exists) throw new HttpError(400, "Uploaded file was not found in storage.");

  if (input.kind === "video" && input.lesson_id) {
    await req.db
      .from("lessons")
      .update({ video_source: "upload", storage_path: input.path })
      .eq("id", input.lesson_id);
    const lesson = await contentSvc.getLessonForStudent(
      req.db, req.role, req.userId, input.lesson_id
    );
    ok(res, lesson);
    return;
  }

  if (input.kind === "resource" && input.lesson_id) {
    const { ext } = sanitizeFilename(input.file_name);
    const fileType = ext.replace(".", "").toUpperCase();
    const label = (input.label || input.file_name).slice(0, 120);
    const dto = await contentSvc.attachResource(
      req.db, req.role, req.userId, input.lesson_id,
      label, fileType, input.file_size, input.path
    );
    ok(res, dto, 201);
    return;
  }

  if (input.kind === "submission" && input.assignment_id) {
    const dto = await assessSvc.submitAssignment(
      req.db, req.userId, input.assignment_id,
      {
        github_url: input.github_url,
        file_path: input.path,
        file_name: input.file_name.slice(0, 200),
      }
    );
    ok(res, dto, 201);
    return;
  }

  throw new HttpError(400, "Missing target id for this upload kind.");
}
