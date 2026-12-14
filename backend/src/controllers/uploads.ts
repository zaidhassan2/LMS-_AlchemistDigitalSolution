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
import { objectInfo, sanitizeFilename, removeObject, type Bucket } from "../services/storage";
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

// Server-side path validation for /uploads/confirm — the client never gets
// to choose where its object lives.
function assertPathAllowed(req: AuthedRequest, input: z.infer<typeof confirmSchema>) {
  const p = input.path;
  if (p.includes("..") || p.includes("\\") || p.startsWith("/")) {
    throw new HttpError(400, "Invalid object path.");
  }
  if (input.kind === "submission") {
    if (!input.assignment_id) throw new HttpError(400, "assignment_id is required.");
    if (!p.startsWith(`${req.userId}/`)) {
      throw new HttpError(400, "Path must be inside your own upload folder.");
    }
    return;
  }
  if (!input.lesson_id) throw new HttpError(400, "lesson_id is required.");
  if (!p.startsWith(`${input.lesson_id}/`)) {
    throw new HttpError(400, "Path must be inside the lesson's upload folder.");
  }
}

// A path may be confirmed exactly once — it cannot be re-pointed at another
// lesson/resource/submission after the fact.
async function assertPathUnclaimed(req: AuthedRequest, path: string) {
  const [lesson, resource, submission] = await Promise.all([
    req.db.from("lessons").select("id").eq("storage_path", path).maybeSingle(),
    req.db.from("lesson_resources").select("id").eq("storage_path", path).maybeSingle(),
    req.db.from("submissions").select("id").eq("file_path", path).maybeSingle(),
  ]);
  if (lesson.data || resource.data || submission.data) {
    throw new HttpError(409, "This upload has already been confirmed.");
  }
}

export async function confirm(req: AuthedRequest, res: Response) {
  const input = parseBody(confirmSchema, req.body);
  await assertUploadAllowed(req, input);
  assertPathAllowed(req, input);

  const expectedBucket = KIND_BUCKET[input.kind];
  if (input.bucket !== expectedBucket) {
    throw new HttpError(400, "Bucket does not match the upload kind.");
  }

  // Real metadata from Storage — client-supplied size/mime are never trusted.
  const info = await objectInfo(expectedBucket, input.path);
  if (!info) {
    throw new HttpError(400, "Uploaded file was not found in storage.");
  }
  const baseName = input.path.split("/").pop() ?? input.file_name;
  const realCheck = checkFileRule(input.kind as UploadKind, {
    name: baseName,
    size: info.size,
    type: info.mimetype,
  });
  if (!realCheck.ok) {
    // The object violates the rules — remove it via the service client so it
    // can't be retried. Log (no PII) if removal itself fails.
    try {
      await removeObject(serviceClient, expectedBucket, input.path);
    } catch (e) {
      console.error(
        "[uploads] failed to remove rejected object:",
        e instanceof Error ? e.message : e
      );
    }
    throw new HttpError(422, realCheck.error);
  }
  await assertPathUnclaimed(req, input.path);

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
    const { ext } = sanitizeFilename(baseName);
    const fileType = ext.replace(".", "").toUpperCase();
    const label = (input.label || input.file_name).slice(0, 120);
    const dto = await contentSvc.attachResource(
      req.db, req.role, req.userId, input.lesson_id,
      label, fileType, info.size, input.path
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
