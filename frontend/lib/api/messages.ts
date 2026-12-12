import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Message, Profile } from "@/lib/types";

type ConversationDTO = {
  id: string;
  kind: "direct" | "batch";
  batch_id?: string;
  other_user_id?: string;
};

// A user only sees conversations they are part of: direct threads where they
// are sender/recipient, and batch threads for batches they belong to (or teach).
export async function listMessages(scope: Scope): Promise<Message[]> {
  if (isSupabaseConfigured()) {
    const convs = await apiFetch<{ data: ConversationDTO[] }>("/conversations");
    const threads = await Promise.all(
      convs.data.map(async (c) => {
        const res = await apiFetch<{
          data: { messages: Message[]; has_more: boolean };
        }>(`/conversations/${c.id}/messages`).catch(() => ({
          data: { messages: [] as Message[], has_more: false },
        }));
        return res.data.messages.map((m) => ({
          ...m,
          recipient_id:
            c.kind === "direct" ? c.other_user_id : m.recipient_id,
          batch_id: c.batch_id,
        }));
      })
    );
    return threads.flat();
  }
  await apiDelay(120);
  let batchIds: string[] = [];
  if (scope.role === "student") {
    batchIds = studentScope(scope).batchIds;
  } else if (scope.role === "instructor") {
    batchIds = instructorScope(scope).batchIds;
  } else {
    batchIds = db.batches.map((b) => b.id);
  }

  return db.messages
    .filter((m) => {
      if (m.batch_id) return batchIds.includes(m.batch_id);
      return (
        m.sender_id === scope.userId || m.recipient_id === scope.userId
      );
    })
    .map((m) => ({ ...m }));
}

export async function listMessagePeers(scope: Scope): Promise<Profile[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Profile[] }>("/message-peers");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "student") {
    // Students talk to their instructors and admins.
    return db.profiles.filter(
      (p) =>
        p.id !== scope.userId &&
        (p.role === "instructor" || p.role === "admin")
    );
  }
  if (scope.role === "instructor") {
    // Instructors talk to students in their batches plus admins.
    const s = instructorScope(scope);
    const studentIds = new Set(s.studentIds);
    return db.profiles.filter(
      (p) =>
        p.id !== scope.userId &&
        (studentIds.has(p.id) || p.role === "admin")
    );
  }
  return db.profiles.filter((p) => p.id !== scope.userId);
}

export async function sendMessage(
  scope: Scope,
  threadId: string,
  body: string,
  options?: { batch_id?: string; recipient_id?: string }
): Promise<Message> {
  if (isSupabaseConfigured()) {
    // threadId is either an existing conversation UUID or the synthetic
    // "uid-uid" id used for brand-new direct threads.
    let conversationId = threadId;
    const isUuid = /^[0-9a-f-]{36}$/i.test(threadId);
    if (!isUuid) {
      if (!options?.recipient_id) throw new Error("No recipient for new thread.");
      const conv = await apiFetch<{ data: { id: string } }>("/conversations", {
        method: "POST",
        body: JSON.stringify({ recipient_id: options.recipient_id }),
      });
      conversationId = conv.data.id;
    }
    const res = await apiFetch<{ data: Message }>(
      `/conversations/${conversationId}/messages`,
      { method: "POST", body: JSON.stringify({ body }) }
    );
    return {
      ...res.data,
      recipient_id: options?.recipient_id,
      batch_id: options?.batch_id,
    };
  }
  await apiDelay(250);
  const msg: Message = {
    id: `msg-${Date.now().toString(36)}`,
    thread_id: threadId,
    sender_id: scope.userId,
    recipient_id: options?.recipient_id,
    batch_id: options?.batch_id,
    body,
    sent_at: "Just now",
    is_unread: false,
  };
  db.messages.push(msg);
  return { ...msg };
}
