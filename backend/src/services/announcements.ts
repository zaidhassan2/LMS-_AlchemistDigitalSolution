import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate } from "../utils/format";
import type { AnnouncementCreateInput } from "../validation/comms";

type Db = SupabaseClient;

export interface AnnouncementDTO {
  id: string;
  batch_id?: string;
  course_id?: string;
  author_id: string;
  author_name?: string;
  title: string;
  body: string;
  tag: "LIVE CLASS" | "UPDATE";
  live_link?: string;
  created_at: string;
  is_read: boolean;
  read_count?: number;
  total_recipients?: number;
}

// Batches/courses the caller can see announcements for.
async function visibleScope(db: Db, role: Role, userId: string): Promise<{ batchIds: string[]; courseIds: string[] }> {
  if (role === "admin") {
    const [{ data: b }, { data: c }] = await Promise.all([
      db.from("batches").select("id"), db.from("courses").select("id"),
    ]);
    return { batchIds: (b ?? []).map((x) => x.id), courseIds: (c ?? []).map((x) => x.id) };
  }
  if (role === "instructor") {
    const [{ data: b }, { data: c }] = await Promise.all([
      db.from("batches").select("id").eq("instructor_id", userId),
      db.from("courses").select("id").or(`instructor_id.eq.${userId},created_by.eq.${userId}`),
    ]);
    return { batchIds: (b ?? []).map((x) => x.id), courseIds: (c ?? []).map((x) => x.id) };
  }
  const { data: enr } = await db.from("enrollments").select("batch_id, course_id").eq("student_id", userId);
  return {
    batchIds: Array.from(new Set((enr ?? []).map((e) => e.batch_id))),
    courseIds: Array.from(new Set((enr ?? []).map((e) => e.course_id))),
  };
}

function audienceFilter(scope: { batchIds: string[]; courseIds: string[] }) {
  const ors: string[] = [];
  if (scope.batchIds.length) ors.push(`batch_id.in.(${scope.batchIds.join(",")})`);
  if (scope.courseIds.length) ors.push(`course_id.in.(${scope.courseIds.join(",")})`);
  return ors.length ? ors.join(",") : "id.eq.00000000-0000-0000-0000-000000000000";
}

export async function listAnnouncements(db: Db, role: Role, userId: string): Promise<AnnouncementDTO[]> {
  const scope = await visibleScope(db, role, userId);
  const { data, error } = await db.from("announcements").select("*")
    .or(audienceFilter(scope)).order("created_at", { ascending: false });
  if (error) throw error;
  const { data: reads } = await db.from("announcement_reads").select("announcement_id").eq("user_id", userId);
  const readSet = new Set((reads ?? []).map((r) => r.announcement_id));

  // Author names + read counts for authors
  const authorIds = Array.from(new Set((data ?? []).map((a) => a.author_id)));
  const { data: profs } = authorIds.length
    ? await db.from("profiles").select("id, full_name").in("id", authorIds)
    : { data: [] };
  const names = new Map((profs ?? []).map((p) => [p.id, p.full_name as string]));

  const out: AnnouncementDTO[] = [];
  for (const a of data ?? []) {
    const isAuthor = a.author_id === userId;
    let readCount: number | undefined;
    let total: number | undefined;
    if (isAuthor) {
      const { count } = await db.from("announcement_reads").select("id", { count: "exact", head: true })
        .eq("announcement_id", a.id as string);
      readCount = count ?? 0;
      total = await recipientCount(db, a);
    }
    out.push({
      id: a.id,
      batch_id: a.batch_id ?? undefined,
      course_id: a.course_id ?? undefined,
      author_id: a.author_id,
      author_name: names.get(a.author_id),
      title: a.title,
      body: a.body,
      tag: (a.tag as AnnouncementDTO["tag"]) ?? "UPDATE",
      live_link: a.live_link ?? undefined,
      created_at: displayDate(a.created_at as string),
      is_read: readSet.has(a.id),
      read_count: readCount,
      total_recipients: total,
    });
  }
  return out;
}

async function recipientCount(db: Db, a: Record<string, unknown>): Promise<number> {
  if (a.batch_id) {
    const { count } = await db.from("enrollments").select("id", { count: "exact", head: true }).eq("batch_id", a.batch_id as string);
    return count ?? 0;
  }
  if (a.course_id) {
    const { count } = await db.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", a.course_id as string);
    return count ?? 0;
  }
  return 0;
}

export async function createAnnouncement(db: Db, role: Role, userId: string, input: AnnouncementCreateInput): Promise<AnnouncementDTO> {
  if (role === "student") throw new HttpError(403, "Forbidden");
  const batchId = input.batch_id || null;
  const courseId = input.course_id || null;

  if (batchId) {
    const { data: batch } = await db.from("batches").select("instructor_id").eq("id", batchId).maybeSingle();
    if (!batch) throw new HttpError(404, "Batch not found.");
    if (role === "instructor" && batch.instructor_id !== userId) {
      throw new HttpError(403, "You can only post to your own batches.");
    }
  }
  if (courseId && role === "instructor") {
    try {
      const { assertCourseEditable } = await import("./content");
      await assertCourseEditable(db, role, userId, courseId);
    } catch {
      throw new HttpError(403, "You can only post to your own courses.");
    }
  }
  if (!batchId && !courseId) throw new HttpError(422, "Choose a batch or course.");

  const { data, error } = await db.from("announcements").insert({
    batch_id: batchId, course_id: courseId, author_id: userId,
    title: input.title, body: input.body,
    tag: input.live_link ? "LIVE CLASS" : "UPDATE",
    live_link: input.live_link || null,
  }).select().single();
  if (error) throw new HttpError(500, "Could not post announcement.");

  const { data: prof } = await db.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  return {
    id: data.id, batch_id: data.batch_id ?? undefined, course_id: data.course_id ?? undefined,
    author_id: data.author_id, author_name: prof?.full_name,
    title: data.title, body: data.body,
    tag: data.tag as AnnouncementDTO["tag"], live_link: data.live_link ?? undefined,
    created_at: "Just now", is_read: false,
    read_count: 0, total_recipients: await recipientCount(db, data),
  };
}

export async function markRead(db: Db, userId: string, announcementId: string): Promise<void> {
  const { data: ann } = await db.from("announcements").select("id").eq("id", announcementId).maybeSingle();
  if (!ann) throw new HttpError(404, "Announcement not found.");
  const { error } = await db.from("announcement_reads").insert({
    announcement_id: announcementId, user_id: userId,
  });
  if (error && String(error.code) !== "23505") throw new HttpError(500, "Could not mark read.");
}

// Unread announcements for the badge: visible announcements minus reads.
export async function unreadAnnouncementCount(db: Db, role: Role, userId: string): Promise<number> {
  const scope = await visibleScope(db, role, userId);
  const { data: anns } = await db.from("announcements").select("id, author_id")
    .or(audienceFilter(scope));
  if (!anns?.length) return 0;
  const { data: reads } = await db.from("announcement_reads").select("announcement_id").eq("user_id", userId);
  const readSet = new Set((reads ?? []).map((r) => r.announcement_id));
  // Authors don't count their own announcements as unread.
  return anns.filter((a) => a.author_id !== userId && !readSet.has(a.id)).length;
}
