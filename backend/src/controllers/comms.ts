import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { HttpError, parseBody, parseParams, parseQuery } from "../middleware/auth";
import * as msgSvc from "../services/messages";
import * as annSvc from "../services/announcements";
import { getAnalytics } from "../services/analytics";
import {
  conversationCreateSchema, messageBodySchema, conversationIdParams,
  announcementIdParams, announcementCreateSchema, messagesQuerySchema,
} from "../validation/comms";

const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ data, error: null });

// ── Conversations ─────────────────────────────────────────────────────────
export async function createConversation(req: AuthedRequest, res: Response) {
  const { recipient_id } = parseBody(conversationCreateSchema, req.body);
  ok(res, await msgSvc.createOrGetConversation(req.db, req.role, req.userId, recipient_id), 201);
}
export async function listConversations(req: AuthedRequest, res: Response) {
  ok(res, await msgSvc.listConversations(req.db, req.userId));
}
export async function listThreadMessages(req: AuthedRequest, res: Response) {
  const { conversationId } = parseParams(conversationIdParams, req.params);
  const q = parseQuery(messagesQuerySchema, req.query);
  ok(res, await msgSvc.listMessages(req.db, req.userId, conversationId, q.limit, q.offset));
}
export async function sendMessage(req: AuthedRequest, res: Response) {
  const { conversationId } = parseParams(conversationIdParams, req.params);
  const { body } = parseBody(messageBodySchema, req.body);
  ok(res, await msgSvc.sendMessage(req.db, req.userId, conversationId, body), 201);
}
export async function markRead(req: AuthedRequest, res: Response) {
  const { conversationId } = parseParams(conversationIdParams, req.params);
  await msgSvc.markConversationRead(req.db, req.userId, conversationId);
  ok(res, { ok: true });
}

// ── Announcements ─────────────────────────────────────────────────────────
export async function listAnnouncements(req: AuthedRequest, res: Response) {
  ok(res, await annSvc.listAnnouncements(req.db, req.role, req.userId));
}
export async function createAnnouncement(req: AuthedRequest, res: Response) {
  const input = parseBody(announcementCreateSchema, req.body);
  ok(res, await annSvc.createAnnouncement(req.db, req.role, req.userId, input), 201);
}
export async function markAnnouncementRead(req: AuthedRequest, res: Response) {
  const { announcementId } = parseParams(announcementIdParams, req.params);
  await annSvc.markRead(req.db, req.userId, announcementId);
  ok(res, { ok: true });
}
export async function unreadAnnouncements(req: AuthedRequest, res: Response) {
  ok(res, { count: await annSvc.unreadAnnouncementCount(req.db, req.role, req.userId) });
}

// Sidebar badge: unread messages + unread announcements.
export async function unreadBadge(req: AuthedRequest, res: Response) {
  const [messages, announcements] = await Promise.all([
    msgSvc.unreadMessageCount(req.db, req.userId),
    annSvc.unreadAnnouncementCount(req.db, req.role, req.userId),
  ]);
  ok(res, { messages, announcements, total: messages + announcements });
}

// ── Analytics ─────────────────────────────────────────────────────────────
export async function adminAnalytics(req: AuthedRequest, res: Response) {
  ok(res, await getAnalytics("admin", req.userId));
}
export async function instructorAnalytics(req: AuthedRequest, res: Response) {
  ok(res, await getAnalytics("instructor", req.userId));
}

export async function messagePeers(req: AuthedRequest, res: Response) {
  ok(res, await msgSvc.listMessagePeers(req.db, req.role, req.userId));
}
