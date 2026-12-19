import { createHash, randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, type Role } from "../middleware/auth";
import { serviceClient } from "../lib/supabase";
import { displayDate } from "../utils/format";

type Db = SupabaseClient;

export interface ConversationDTO {
  id: string;
  kind: "direct" | "batch";
  other_user_id?: string;
  other_name?: string;
  other_role?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
}
export interface MessageDTO {
  id: string;
  conversation_id: string;
  thread_id: string; // frontend compat: = conversation_id for direct threads
  sender_id: string;
  sender_name?: string;
  recipient_id?: string;
  body: string;
  sent_at: string;
  is_unread: boolean;
}

async function isParticipant(db: Db, conversationId: string, userId: string): Promise<boolean> {
  const { data } = await db.from("conversation_participants").select("user_id")
    .eq("conversation_id", conversationId).eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

// Who may this user message?
async function canMessage(db: Db, role: Role, userId: string, recipientId: string): Promise<void> {
  if (recipientId === userId) throw new HttpError(422, "Cannot start a conversation with yourself.");
  const { data: recip } = await db.from("profiles").select("role").eq("id", recipientId).maybeSingle();
  if (!recip) throw new HttpError(404, "Recipient not found.");
  const rRole = recip.role as string;

  if (role === "admin") return; // admin may message anyone

  if (role === "student") {
    if (rRole === "admin") return;
    if (rRole !== "instructor") throw new HttpError(403, "Students can only message instructors or admins.");
    // Recipient must teach one of the student's batches.
    const { data: enr } = await db.from("enrollments").select("batch_id").eq("student_id", userId);
    const batchIds = (enr ?? []).map((e) => e.batch_id);
    if (!batchIds.length) throw new HttpError(403, "You are not enrolled in any batch.");
    const { data: batch } = await db.from("batches").select("id")
      .eq("instructor_id", recipientId).in("id", batchIds).limit(1).maybeSingle();
    if (!batch) throw new HttpError(403, "You can only message instructors of your batches.");
    return;
  }

  if (role === "instructor") {
    if (rRole === "admin") return;
    if (rRole !== "student") throw new HttpError(403, "Instructors can only message their students or admins.");
    // Recipient must be enrolled in one of this instructor's batches/courses.
    const { data: myBatches } = await db.from("batches").select("id").eq("instructor_id", userId);
    const { data: myCourses } = await db.from("courses").select("id").or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
    const bIds = (myBatches ?? []).map((b) => b.id);
    const cIds = (myCourses ?? []).map((c) => c.id);
    if (!bIds.length && !cIds.length) throw new HttpError(403, "You have no students.");
    let q = db.from("enrollments").select("id").eq("student_id", recipientId);
    const ors: string[] = [];
    if (bIds.length) ors.push(`batch_id.in.(${bIds.join(",")})`);
    if (cIds.length) ors.push(`course_id.in.(${cIds.join(",")})`);
    q = q.or(ors.join(","));
    const { data: e } = await q.limit(1).maybeSingle();
    if (!e) throw new HttpError(403, "You can only message your own students.");
    return;
  }
  throw new HttpError(403, "Forbidden");
}

// Deterministic conversation id for a direct pair — guarantees one
// conversation per user pair without needing to read hidden participant rows.
function directConversationId(a: string, b: string): string {
  const [lo, hi] = [a, b].sort();
  const h = createHash("sha1").update(`fgl-direct:${lo}:${hi}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export async function createOrGetConversation(db: Db, role: Role, userId: string, recipientId: string): Promise<ConversationDTO> {
  await canMessage(db, role, userId, recipientId);

  const convId = directConversationId(userId, recipientId);
  const { data: existing } = await db.from("conversations").select("id").eq("id", convId).maybeSingle();
  if (existing) {
    // Ensure both participants exist (idempotent for legacy rows).
    await db.from("conversation_participants").upsert(
      { conversation_id: convId, user_id: userId },
      { onConflict: "conversation_id,user_id", ignoreDuplicates: true }
    );
    return getConversation(db, userId, convId);
  }

  // Insert WITHOUT .select() — INSERT...RETURNING applies the SELECT policy,
  // and a brand-new conversation has no participants yet so the row would be
  // invisible. Self first (cp_insert allows user_id = auth.uid()), then the
  // other participant (allowed once we're a participant of the conversation).
  const { error } = await db.from("conversations").insert({ id: convId, kind: "direct" });
  if (error && String(error.code) !== "23505") throw new HttpError(500, "Could not create conversation.");
  await db.from("conversation_participants").upsert(
    { conversation_id: convId, user_id: userId },
    { onConflict: "conversation_id,user_id", ignoreDuplicates: true }
  );
  await db.from("conversation_participants").upsert(
    { conversation_id: convId, user_id: recipientId },
    { onConflict: "conversation_id,user_id", ignoreDuplicates: true }
  );
  return getConversation(db, userId, convId);
}

export async function getConversation(db: Db, userId: string, conversationId: string): Promise<ConversationDTO> {
  if (!(await isParticipant(db, conversationId, userId))) throw new HttpError(403, "Not a participant.");
  const { data: conv } = await db.from("conversations").select("*").eq("id", conversationId).single();
  const { data: parts } = await db.from("conversation_participants").select("user_id, last_read_at").eq("conversation_id", conversationId);
  const other = (parts ?? []).find((p) => p.user_id !== userId);
  let otherName = "", otherRole = "";
  if (other) {
    const { data: prof } = await db.from("profiles").select("full_name, role").eq("id", other.user_id).maybeSingle();
    otherName = prof?.full_name ?? "";
    otherRole = prof?.role ?? "";
  }
  const { data: lastMsg } = await db.from("messages").select("body, created_at")
    .eq("conversation_id", conversationId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: me } = await db.from("conversation_participants").select("last_read_at")
    .eq("conversation_id", conversationId).eq("user_id", userId).maybeSingle();
  const lastRead = me?.last_read_at ?? "1970-01-01";
  const { count: unread } = await db.from("messages").select("id", { count: "exact", head: true })
    .eq("conversation_id", conversationId).neq("sender_id", userId).gt("created_at", lastRead);
  return {
    id: conversationId,
    kind: conv?.kind ?? "direct",
    other_user_id: other?.user_id,
    other_name: otherName,
    other_role: otherRole,
    last_message: lastMsg?.body,
    last_message_at: lastMsg ? displayDate(lastMsg.created_at as string) : undefined,
    unread_count: unread ?? 0,
  };
}

export async function listConversations(db: Db, userId: string): Promise<ConversationDTO[]> {
  const { data: mine } = await db.from("conversation_participants").select("conversation_id").eq("user_id", userId);
  const ids = (mine ?? []).map((p) => p.conversation_id);
  if (!ids.length) return [];
  const out: ConversationDTO[] = [];
  for (const id of ids) {
    try { out.push(await getConversation(db, userId, id)); } catch { /* skip */ }
  }
  return out.sort((a, b) => (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""));
}

export async function listMessages(db: Db, userId: string, conversationId: string, limit = 50, offset = 0): Promise<{ messages: MessageDTO[]; has_more: boolean }> {
  if (!(await isParticipant(db, conversationId, userId))) throw new HttpError(403, "Not a participant.");
  const { data: msgs, error } = await db.from("messages").select("*")
    .eq("conversation_id", conversationId).order("created_at", { ascending: false })
    .range(offset, offset + limit);
  if (error) throw error;
  const rows = (msgs ?? []).reverse();
  const senderIds = Array.from(new Set(rows.map((m) => m.sender_id)));
  const { data: profs } = senderIds.length
    ? await db.from("profiles").select("id, full_name").in("id", senderIds)
    : { data: [] };
  const names = new Map((profs ?? []).map((p) => [p.id, p.full_name as string]));
  const { data: me } = await db.from("conversation_participants").select("last_read_at")
    .eq("conversation_id", conversationId).eq("user_id", userId).maybeSingle();
  const lastRead = me?.last_read_at ?? "1970-01-01";
  return {
    messages: rows.map((m) => ({
      id: m.id,
      conversation_id: m.conversation_id,
      thread_id: m.conversation_id,
      sender_id: m.sender_id,
      sender_name: names.get(m.sender_id),
      body: m.body,
      sent_at: displayDate(m.created_at as string),
      is_unread: m.sender_id !== userId && (m.created_at as string) > lastRead,
    })),
    has_more: rows.length === limit + 1 || (msgs?.length ?? 0) > limit,
  };
}

export async function sendMessage(db: Db, userId: string, conversationId: string, body: string): Promise<MessageDTO> {
  if (!(await isParticipant(db, conversationId, userId))) throw new HttpError(403, "Not a participant.");
  const { data, error } = await db.from("messages").insert({
    conversation_id: conversationId, sender_id: userId, body: body.trim(),
  }).select().single();
  if (error) throw new HttpError(500, "Could not send message.");
  const { data: prof } = await db.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  return {
    id: data.id, conversation_id: data.conversation_id, thread_id: data.conversation_id,
    sender_id: data.sender_id, sender_name: prof?.full_name,
    body: data.body, sent_at: "Just now", is_unread: false,
  };
}

export async function markConversationRead(db: Db, userId: string, conversationId: string): Promise<void> {
  // Participant check first (RLS-scoped read), then the write goes through
  // the service client so it always lands for exactly this (conversation,
  // caller) row — the participant row itself is RLS-hidden from others.
  if (!(await isParticipant(db, conversationId, userId))) throw new HttpError(403, "Not a participant.");
  await serviceClient.from("conversation_participants")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId).eq("user_id", userId);
}

// Unread message count for the sidebar badge. Announcement unread is added
// by the announcements service at the route level.
export async function unreadMessageCount(db: Db, userId: string): Promise<number> {
  const { data: parts } = await db.from("conversation_participants").select("conversation_id, last_read_at").eq("user_id", userId);
  let total = 0;
  for (const p of parts ?? []) {
    const { count } = await db.from("messages").select("id", { count: "exact", head: true })
      .eq("conversation_id", p.conversation_id).neq("sender_id", userId).gt("created_at", p.last_read_at);
    total += count ?? 0;
  }
  return total;
}

// Profiles the caller is allowed to start a conversation with — same rules
// as canMessage, evaluated per candidate.
export async function listMessagePeers(db: Db, role: Role, userId: string) {
  let q = db.from("profiles").select("*").neq("id", userId);
  if (role === "student") q = q.in("role", ["instructor", "admin"]);
  else if (role === "instructor") q = q.in("role", ["student", "admin"]);
  const { data: candidates, error } = await q;
  if (error) throw error;

  const { toProfileDTO } = await import("./students");
  const out = [];
  for (const p of candidates ?? []) {
    try {
      await canMessage(db, role, userId, p.id as string);
      out.push(toProfileDTO(p));
    } catch { /* not messageable */ }
  }
  return out;
}
