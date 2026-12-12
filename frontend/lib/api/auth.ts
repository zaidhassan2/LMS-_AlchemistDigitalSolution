import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Session } from "@/lib/auth/session";
import { Profile } from "@/lib/types";

// Mirrors the future Supabase auth service. getSessionProfile() currently
// reads the httpOnly mock cookie via /api/session; login/logout call the mock
// route handlers that set/clear fl_session.

export async function getSessionProfile(): Promise<{
  user: Session;
  profile: Profile;
} | null> {
  await apiDelay(120);
  try {
    const res = await fetch("/api/session", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return { user: data.user, profile: data.profile };
  } catch {
    return null;
  }
}

export async function login(payload: {
  role: "student" | "instructor" | "admin";
  email: string;
  password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await apiDelay(350);
  const res = await fetch("/api/mock-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error ?? "Email or password is incorrect." };
  }
  return { ok: true };
}

export async function logout(): Promise<void> {
  await apiDelay(120);
  await fetch("/api/mock-logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
}
