import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Announcement } from "@/lib/types";
import { announcementSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

export type AnnouncementFormInput = z.infer<typeof announcementSchema>;

export async function listAnnouncements(
  scope: Scope
): Promise<(Announcement & { is_read: boolean })[]> {
  const res = await apiFetch<{ data: (Announcement & { is_read: boolean })[] }>(
    "/announcements"
  );
  return res.data.map((a) => ({ ...a, batch_id: a.batch_id ?? "" }));
}

export async function createAnnouncement(
  scope: Scope,
  input: AnnouncementFormInput
): Promise<Announcement> {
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

export async function markAnnouncementRead(
  scope: Scope,
  announcementId: string
): Promise<void> {
  await apiFetch(`/announcements/${announcementId}/read`, { method: "POST" });
}
