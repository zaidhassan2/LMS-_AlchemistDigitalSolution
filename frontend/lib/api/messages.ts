import { apiFetch } from "./client";
import { Scope } from "./scope";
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

export async function listMessagePeers(scope: Scope): Promise<Profile[]> {
  const res = await apiFetch<{ data: Profile[] }>("/message-peers");
  return res.data;
}

export async function sendMessage(
  scope: Scope,
  threadId: string,
  body: string,
  options?: { batch_id?: string; recipient_id?: string }
): Promise<Message> {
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
