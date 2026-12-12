import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Announcement } from "@/lib/types";
import { announcementSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

export type AnnouncementFormInput = z.infer<typeof announcementSchema>;

function scopedBatchIds(scope: Scope): string[] {
  if (scope.role === "admin") return db.batches.map((b) => b.id);
  if (scope.role === "instructor") return instructorScope(scope).batchIds;
  return studentScope(scope).batchIds;
}

export async function listAnnouncements(
  scope: Scope
): Promise<(Announcement & { is_read: boolean })[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: (Announcement & { is_read: boolean })[] }>(
      "/announcements"
    );
    return res.data.map((a) => ({ ...a, batch_id: a.batch_id ?? "" }));
  }
  await apiDelay(120);
  const batchIds = scopedBatchIds(scope);
  return db.announcements
    .filter((a) => batchIds.includes(a.batch_id))
    .map((a) => ({
      ...a,
      is_read: db.announcementReads.some(
        (r) => r.announcement_id === a.id && r.user_id === scope.userId
      ),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createAnnouncement(
  scope: Scope,
  input: AnnouncementFormInput
): Promise<Announcement> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Announcement }>("/announcements", {
      method: "POST",
      body: JSON.stringify({
        title: input.title,
        body: input.body,
        live_link: input.live_link || "",
        batch_id: input.batch_id || "",
      }),
    });
    return res.data;
  }
  await apiDelay(400);
  if (scope.role === "student") throw new Error("Forbidden");
  const batch = db.batches.find((b) => b.id === input.batch_id);
  if (!batch) throw new Error("Batch not found.");
  if (scope.role === "instructor" && batch.instructor_id !== scope.userId) {
    throw new Error("You can only post to your own batches.");
  }
  const ann: Announcement = {
    id: `ann-${Date.now().toString(36)}`,
    batch_id: input.batch_id,
    author_id: scope.userId,
    title: input.title,
    body: input.body,
    tag: input.live_link ? "LIVE CLASS" : "UPDATE",
    live_link: input.live_link || undefined,
    created_at: "11 Dec 2026 · Just now",
    read_count: 1,
    total_recipients: batch.student_count,
  };
  db.announcements.unshift(ann);
  return { ...ann };
}

export async function markAnnouncementRead(
  scope: Scope,
  announcementId: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await apiFetch(`/announcements/${announcementId}/read`, { method: "POST" });
    return;
  }
  await apiDelay(150);
  const ann = db.announcements.find((a) => a.id === announcementId);
  if (!ann) return;
  if (
    scope.role !== "admin" &&
    !scopedBatchIds(scope).includes(ann.batch_id)
  ) {
    return;
  }
  const exists = db.announcementReads.some(
    (r) => r.announcement_id === announcementId && r.user_id === scope.userId
  );
  if (!exists) {
    db.announcementReads.push({
      announcement_id: announcementId,
      user_id: scope.userId,
      read_at: "11 Dec 2026",
    });
    ann.read_count += 1;
  }
}
