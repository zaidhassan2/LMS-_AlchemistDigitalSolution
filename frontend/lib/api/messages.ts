import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, instructorScope, studentScope } from "./scope";
import { Message, Profile } from "@/lib/types";

// A user only sees conversations they are part of: direct threads where they
// are sender/recipient, and batch threads for batches they belong to (or teach).
export async function listMessages(scope: Scope): Promise<Message[]> {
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
