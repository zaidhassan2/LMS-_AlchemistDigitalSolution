import { apiFetch } from "./client";
import { signUpload, putToSignedUrl } from "./uploads";
import { Scope } from "./scope";
import { LessonResource } from "@/lib/types";

export type ResourceInput = {
  label: string;
  file_type: LessonResource["file_type"];
  size: string;
  file?: File;
};

export async function attachResource(
  scope: Scope,
  lessonId: string,
  input: ResourceInput,
  onProgress?: (pct: number) => void
): Promise<LessonResource> {
  if (!input.file) throw new Error("A file is required to attach a resource.");
  const sign = await signUpload({
    kind: "resource",
    file: input.file,
    lessonId,
    label: input.label,
  });
  if (sign.mode === "proxy") {
    // Local dev storage — legacy multipart path.
    const fd = new FormData();
    fd.append("file", input.file);
    fd.append("label", input.label);
    const res = await apiFetch<{ data: LessonResource }>(
      `/lessons/${lessonId}/resources`,
      { method: "POST", body: fd }
    );
    return res.data;
  }
  await putToSignedUrl(sign, input.file, onProgress);
  const res = await apiFetch<{ data: LessonResource }>("/uploads/confirm", {
    method: "POST",
    body: JSON.stringify({
      kind: "resource",
      bucket: sign.bucket,
      path: sign.path,
      file_name: input.file.name,
      file_size: input.file.size,
      mime_type: input.file.type || "application/octet-stream",
      lesson_id: lessonId,
      label: input.label,
    }),
  });
  return res.data;
}

export async function removeResource(
  scope: Scope,
  lessonId: string,
  resourceId: string
): Promise<void> {
  await apiFetch(`/lessons/${lessonId}/resources/${resourceId}`, { method: "DELETE" });
}

// Signed URL for a lesson resource download.
export async function resourceFileUrl(
  scope: Scope,
  lessonId: string,
  resourceId: string
): Promise<string> {
  const res = await apiFetch<{ data: { url: string } }>(
    `/lessons/${lessonId}/resources/${resourceId}/url`
  );
  return res.data.url;
}
