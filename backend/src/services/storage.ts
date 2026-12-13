import crypto from "crypto";
import fs from "fs";
import path from "path";
import { config } from "../config";
import { serviceClient } from "../lib/supabase";
import { HttpError } from "../middleware/auth";

// Storage abstraction.
// - "supabase" (default): real Supabase Storage via supabase-js.
//   Uploads go through the USER's client (storage RLS applies);
//   signed URLs are minted with the service client (60s expiry).
// - "local" (dev): files on disk under backend/.uploads, URLs signed with
//   HMAC and served by GET /files/:bucket/* — lets the whole flow run on a
//   bare Postgres+PostgREST stack with no Storage API.

export type Bucket =
  | "thumbnails"
  | "lesson-videos"
  | "lesson-resources"
  | "submissions"
  | "receipts-certificates";

const LOCAL_ROOT = path.resolve(__dirname, "../../.uploads");
const SIGN_TTL_MS = 60_000;

function sign(payload: string): string {
  return crypto.createHmac("sha256", config.jwtSecret || "dev").update(payload).digest("hex");
}

export function publicBaseUrl(): string {
  return config.frontendUrl; // unused for API URLs; kept for symmetry
}

export function apiPublicUrl(): string {
  return process.env.API_PUBLIC_URL ?? `http://localhost:${config.port}`;
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------
export async function putObject(
  db: ReturnType<typeof import("../lib/supabase").userClient>,
  bucket: Bucket,
  objectPath: string,
  body: Buffer,
  contentType: string
): Promise<void> {
  if (config.storageMode === "local") {
    const dest = path.join(LOCAL_ROOT, bucket, objectPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, body);
    return;
  }
  const { error } = await db.storage.from(bucket).upload(objectPath, body, {
    contentType,
    upsert: true,
  });
  if (error) throw new HttpError(500, `Upload failed: ${error.message}`);
}

// ---------------------------------------------------------------------------
// URLs
// ---------------------------------------------------------------------------
// Public bucket (thumbnails) → permanent URL. Private → signed (60s).
// Remove an object after a later validation/DB step fails, so rejected
// uploads cannot leave orphan files behind.
export async function removeObject(
  db: ReturnType<typeof import("../lib/supabase").userClient>,
  bucket: Bucket,
  objectPath: string
): Promise<void> {
  if (config.storageMode === "local") {
    const dest = path.resolve(LOCAL_ROOT, bucket, objectPath);
    if (dest.startsWith(LOCAL_ROOT) && fs.existsSync(dest)) fs.unlinkSync(dest);
    return;
  }
  await db.storage.from(bucket).remove([objectPath]);
}

export async function objectUrl(
  bucket: Bucket,
  objectPath: string,
  opts: { signed?: boolean; expiresIn?: number } = {}
): Promise<string> {
  const signed = opts.signed ?? bucket !== "thumbnails";
  const ttl = opts.expiresIn ?? 60;

  if (config.storageMode === "local") {
    const base = `${apiPublicUrl()}/files/${bucket}/${objectPath}`;
    if (!signed) return base;
    const exp = Date.now() + ttl * 1000;
    const sig = sign(`${bucket}/${objectPath}:${exp}`);
    return `${base}?exp=${exp}&sig=${sig}`;
  }

  if (!signed) {
    const { data } = serviceClient.storage.from(bucket).getPublicUrl(objectPath);
    return data.publicUrl;
  }
  const { data, error } = await serviceClient.storage
    .from(bucket)
    .createSignedUrl(objectPath, ttl);
  if (error || !data?.signedUrl) throw new HttpError(500, "Could not create signed URL.");
  return data.signedUrl;
}

// Verify an HMAC-signed local file URL. Returns the fs path or null.
export function verifyLocalSignature(
  bucket: string,
  objectPath: string,
  exp: string,
  sig: string
): string | null {
  const expiry = Number(exp);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return null;
  const expected = sign(`${bucket}/${objectPath}:${exp}`);
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const resolved = path.resolve(LOCAL_ROOT, bucket, objectPath);
  if (!resolved.startsWith(LOCAL_ROOT)) return null;
  return resolved;
}

const EXT_MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".zip": "application/zip",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

// Real object metadata (size + mime) straight from Storage — used by
// /uploads/confirm so client-supplied file_size/mime_type are never trusted.
export async function objectInfo(
  bucket: Bucket,
  objectPath: string
): Promise<{ size: number; mimetype: string } | null> {
  const ext = path.posix.extname(objectPath).toLowerCase();
  const fallbackMime = EXT_MIME[ext] ?? "";
  if (config.storageMode === "local") {
    const p = path.resolve(LOCAL_ROOT, bucket, objectPath);
    if (!p.startsWith(LOCAL_ROOT) || !fs.existsSync(p)) return null;
    return { size: fs.statSync(p).size, mimetype: fallbackMime };
  }
  const dir = path.posix.dirname(objectPath);
  const base = path.posix.basename(objectPath);
  const { data, error } = await serviceClient.storage.from(bucket).list(dir, {
    limit: 100,
    search: base,
  });
  if (error) return null;
  const obj = (data ?? []).find((o) => o.name === base);
  if (!obj) return null;
  const meta = (obj.metadata ?? {}) as { size?: number; mimetype?: string };
  return {
    size: Number(meta.size ?? 0),
    mimetype: meta.mimetype || fallbackMime,
  };
}

// Confirm a direct-to-Storage upload actually landed before the DB write.
export async function objectExists(
  bucket: Bucket,
  objectPath: string
): Promise<boolean> {
  if (config.storageMode === "local") {
    const p = path.resolve(LOCAL_ROOT, bucket, objectPath);
    return p.startsWith(LOCAL_ROOT) && fs.existsSync(p);
  }
  const dir = path.posix.dirname(objectPath);
  const base = path.posix.basename(objectPath);
  const { data, error } = await serviceClient.storage.from(bucket).list(dir, {
    limit: 100,
    search: base,
  });
  if (error) return false;
  return (data ?? []).some((o) => o.name === base);
}

// Sanitize an uploaded filename → safe basename + lowercase ext.
export function sanitizeFilename(name: string): { base: string; ext: string } {
  const cleaned = name.replace(/[^\w.\-]+/g, "_").replace(/^\.+/, "").slice(-80);
  const ext = path.extname(cleaned).toLowerCase();
  const base = path.basename(cleaned, ext) || "file";
  return { base, ext };
}
