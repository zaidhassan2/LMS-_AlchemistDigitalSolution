"use client";

// Direct-to-Supabase-Storage uploads with progress.
//
// Vercel rejects request bodies over ~4.5 MB, so large files never pass
// through the Express API:
//   1. POST /uploads/sign    → backend authorizes and returns a Supabase
//      signed upload URL + token + object path.
//   2. Browser uploads the file straight to Storage (XHR → real progress).
//   3. POST /uploads/confirm → backend verifies the object exists and
//      writes the path to the DB.
//
// When the backend reports mode:"proxy" (local STORAGE_MODE=local dev),
// callers fall back to the legacy multipart endpoints.

import { apiFetch } from "./client";

export type UploadKind = "video" | "resource" | "submission";

type SignResponse =
  | { mode: "proxy" }
  | {
      mode: "signed";
      bucket: string;
      path: string;
      upload_url: string;
      token: string;
    };

export type SignedUpload = Extract<SignResponse, { mode: "signed" }>;

export async function signUpload(input: {
  kind: UploadKind;
  file: File;
  lessonId?: string;
  assignmentId?: string;
  label?: string;
}): Promise<SignResponse> {
  const res = await apiFetch<{ data: SignResponse }>("/uploads/sign", {
    method: "POST",
    body: JSON.stringify({
      kind: input.kind,
      file_name: input.file.name,
      file_size: input.file.size,
      mime_type: input.file.type || "application/octet-stream",
      lesson_id: input.lessonId,
      assignment_id: input.assignmentId,
      label: input.label,
    }),
  });
  return res.data;
}

// POST the file to the signed URL with real upload-progress events.
// Mirrors what @supabase/supabase-js uploadToSignedUrl does internally.
export function putToSignedUrl(
  upload: SignedUpload,
  file: File,
  onProgress?: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", upload.upload_url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(file);
  });
}

export async function confirmUpload(input: {
  kind: UploadKind;
  upload: SignedUpload;
  file: File;
  lessonId?: string;
  assignmentId?: string;
  label?: string;
}): Promise<unknown> {
  const res = await apiFetch<{ data: unknown }>("/uploads/confirm", {
    method: "POST",
    body: JSON.stringify({
      kind: input.kind,
      bucket: input.upload.bucket,
      path: input.upload.path,
      file_name: input.file.name,
      file_size: input.file.size,
      mime_type: input.file.type || "application/octet-stream",
      lesson_id: input.lessonId,
      assignment_id: input.assignmentId,
      label: input.label,
    }),
  });
  return res.data;
}
