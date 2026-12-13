import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Batch, Enrollment, Profile } from "@/lib/types";
import { NewBatchInput } from "@/lib/validation/schemas";

export async function listBatches(scope: Scope): Promise<Batch[]> {
  const res = await apiFetch<{ data: Batch[] }>("/batches");
  return res.data;
}

export async function createBatch(
  scope: Scope,
  input: NewBatchInput
): Promise<Batch> {
  const res = await apiFetch<{ data: Batch }>("/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function listBatchRoster(
  scope: Scope,
  batchId: string
): Promise<{ enrollment: Enrollment; profile: Profile }[]> {
  const res = await apiFetch<{ data: { enrollment: Enrollment; profile: Profile }[] }>(
    `/batches/${batchId}/roster`
  );
  return res.data;
}

export async function assignStudentToBatch(
  scope: Scope,
  batchId: string,
  studentId: string
): Promise<void> {
  await apiFetch(`/batches/${batchId}/roster`, {
    method: "POST",
    body: JSON.stringify({ student_id: studentId }),
  });
}

export async function removeStudentFromBatch(
  scope: Scope,
  batchId: string,
  studentId: string
): Promise<void> {
  await apiFetch(`/batches/${batchId}/roster/${studentId}`, { method: "DELETE" });
}
