import multer from "multer";
import { HttpError } from "./auth";

// Server-side file validation — mirrors /lib/validation/common.ts FILE_RULES.
// Multer memory storage; the controller writes to Supabase Storage (or local
// disk in dev) as {bucket}/{uuid}/{rand}.{ext}.

export type UploadKind = "video" | "resource" | "image" | "submission";

export const RULES: Record<UploadKind, { maxBytes: number; mime: string[]; ext: string[]; label: string }> = {
  video: {
    maxBytes: 50 * 1024 * 1024,
    mime: ["video/mp4", "video/webm"],
    ext: [".mp4", ".webm"],
    label: "MP4 or WebM video up to 50 MB",
  },
  resource: {
    maxBytes: 20 * 1024 * 1024,
    mime: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/zip",
      "application/x-zip-compressed",
    ],
    ext: [".pdf", ".docx", ".pptx", ".zip"],
    label: "PDF, DOCX, PPTX or ZIP up to 20 MB",
  },
  image: {
    maxBytes: 2 * 1024 * 1024,
    mime: ["image/jpeg", "image/png", "image/webp"],
    ext: [".jpg", ".jpeg", ".png", ".webp"],
    label: "JPG, PNG or WebP image up to 2 MB",
  },
  submission: {
    maxBytes: 20 * 1024 * 1024,
    mime: ["application/pdf", "application/zip", "application/x-zip-compressed"],
    ext: [".pdf", ".zip"],
    label: "PDF or ZIP file up to 20 MB",
  },
};

export function makeUpload(kind: UploadKind, field = "file") {
  const rule = RULES[kind];
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: rule.maxBytes, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = `.${(file.originalname.split(".").pop() ?? "").toLowerCase()}`;
      const mimeOk = rule.mime.includes(file.mimetype);
      const extOk = rule.ext.includes(ext);
      // Both signals must agree where possible; a renamed .exe→.pdf fails MIME.
      if (!mimeOk || !extOk) {
        return cb(new HttpError(422, `Unsupported file. Allowed: ${rule.label}.`));
      }
      cb(null, true);
    },
  }).single(field);
}

// Validate a file descriptor against a kind's rules WITHOUT multer — used by
// the signed direct-to-Storage upload flow where the file never passes
// through Express.
export function checkFileRule(
  kind: UploadKind,
  file: { name: string; size: number; type: string }
): { ok: true } | { ok: false; error: string } {
  const rule = RULES[kind];
  const ext = `.${(file.name.split(".").pop() ?? "").toLowerCase()}`;
  const mimeOk = rule.mime.includes(file.type);
  const extOk = rule.ext.includes(ext);
  if (!mimeOk || !extOk) {
    return { ok: false, error: `Unsupported file. Allowed: ${rule.label}.` };
  }
  if (file.size <= 0 || file.size > rule.maxBytes) {
    return { ok: false, error: "File is too large." };
  }
  return { ok: true };
}

// multer errors → HttpError
export function uploadErrorHandler(err: unknown, _req: unknown, _res: unknown, next: (e?: unknown) => void) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new HttpError(422, "File is too large."));
    }
    return next(new HttpError(400, "Upload failed."));
  }
  next(err);
}
