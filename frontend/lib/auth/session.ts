// Mock session helpers. The real Supabase session will replace this module;
// pages only depend on the Session shape exported here.
//
// NOTE: fl_session is set as an httpOnly cookie by /api/mock-login so the
// browser JS cannot read or forge it. Middleware verifies the signature.
// This file must stay runtime-agnostic (no Node APIs) because middleware.ts
// imports it and runs on the edge runtime.

export type SessionRole = "admin" | "instructor" | "student";

export type Session = {
  userId: string;
  role: SessionRole;
  name: string;
  email: string;
  exp: number; // epoch ms
};

export const SESSION_COOKIE = "fl_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8h mock session

// Demo-only signature secret. NOT a real credential — replaced by Supabase JWT
// verification when the backend lands.
const MOCK_SECRET = "forgeline-academy-mock-session-v1";

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function b64urlEncode(input: string): string {
  // UTF-8 safe base64url
  const bytes = new TextEncoder().encode(input);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b === undefined ? 0 : b >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | (c === undefined ? 0 : c >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}

function b64urlDecode(input: string): string {
  const clean = input.replace(/=+$/, "");
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v === -1) continue;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

// Tiny non-crypto signature so the cookie looks signed. Middleware treats this
// as UX-only; real enforcement will be Supabase JWT + RLS.
function sign(payload: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const sig =
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (h1 >>> 0).toString(16).padStart(8, "0");
  // mix in the secret so the signature depends on it
  let salt = 0;
  for (let i = 0; i < MOCK_SECRET.length; i++) {
    salt = (salt * 31 + MOCK_SECRET.charCodeAt(i)) >>> 0;
  }
  return sig + salt.toString(16).padStart(8, "0");
}

export function encodeSessionCookie(
  session: Omit<Session, "exp">
): string {
  const full: Session = { ...session, exp: Date.now() + SESSION_TTL_MS };
  const payload = b64urlEncode(JSON.stringify(full));
  return `${payload}.${sign(payload)}`;
}

export function decodeSessionCookie(
  raw: string | undefined | null
): Session | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (sign(payload) !== sig) return null;
  try {
    const session = JSON.parse(b64urlDecode(payload)) as Session;
    if (!session.userId || !session.role || !session.exp) return null;
    if (session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}
