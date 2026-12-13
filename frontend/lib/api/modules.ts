import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Module } from "@/lib/types";

export async function listModules(scope: Scope): Promise<Module[]> {
  const res = await apiFetch<{ data: Module[] }>("/modules");
  return res.data;
}

export async function createModule(
  scope: Scope,
  courseId: string,
  title: string
): Promise<Module> {
  const res = await apiFetch<{ data: Module }>("/modules", {
    method: "POST",
    body: JSON.stringify({ course_id: courseId, title }),
  });
  return res.data;
}

export async function renameModule(
  scope: Scope,
  moduleId: string,
  title: string
): Promise<Module> {
  const res = await apiFetch<{ data: Module }>(`/modules/${moduleId}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
  return res.data;
}

export async function deleteModule(
  scope: Scope,
  moduleId: string
): Promise<void> {
  await apiFetch(`/modules/${moduleId}`, { method: "DELETE" });
}

export async function reorderModule(
  scope: Scope,
  moduleId: string,
  direction: "up" | "down"
): Promise<void> {
  const all = await apiFetch<{ data: Module[] }>("/modules");
  const target = all.data.find((m) => m.id === moduleId);
  if (!target) return;
  const siblings = all.data
    .filter((m) => m.course_id === target.course_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((m) => m.id === moduleId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  [siblings[idx], siblings[swapIdx]] = [siblings[swapIdx], siblings[idx]];
  await apiFetch(`/courses/${target.course_id}/modules/reorder`, {
    method: "PATCH",
    body: JSON.stringify({ ordered_ids: siblings.map((m) => m.id) }),
  });
}
