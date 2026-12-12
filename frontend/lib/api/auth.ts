import { apiDelay, apiFetch, ApiError } from "./client";
import { Session } from "@/lib/auth/session";
import { Profile, Role } from "@/lib/types";
import { getSupabase, isSupabaseConfigured, API_BASE } from "@/lib/supabase/client";

// Auth service. Two modes:
//  - REAL: Supabase Auth (email+password) + Bearer token to the Express API.
//    Active when NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
//  - MOCK: httpOnly cookie demo session via /api/mock-login (local UI work only).

async function mockSessionProfile(): Promise<{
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

export async function getSessionProfile(): Promise<{
  user: Session;
  profile: Profile;
} | null> {
  const sb = getSupabase();
  if (!sb) return mockSessionProfile();

  const {
    data: { session },
  } = await sb.auth.getSession();
  if (!session) return null;

  try {
    const json = await apiFetch<{ data: { user: Session; profile: Profile } }>(
      "/auth/me"
    );
    return { user: json.data.user, profile: json.data.profile };
  } catch {
    return null;
  }
}

export async function login(payload: {
  role: Role;
  email: string;
  password: string;
}): Promise<{ ok: true; role?: Role } | { ok: false; error: string }> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });
    if (error) {
      // Generic message — never reveal which field failed.
      return { ok: false, error: "Email or password is incorrect." };
    }
    // Role comes from the profile, not the form selection.
    const me = await getSessionProfile();
    return { ok: true, role: me?.profile.role ?? payload.role };
  }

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
  return { ok: true, role: payload.role };
}

export async function register(payload: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  role: "student" | "instructor";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: "Registration is only available on the live site.",
    };
  }
  try {
    await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      toastOnError: false,
    });
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof ApiError ? e.message : "Registration failed. Try again.",
    };
  }
}

export async function logout(): Promise<void> {
  const sb = getSupabase();
  if (sb) {
    await sb.auth.signOut();
    return;
  }
  await apiDelay(120);
  await fetch("/api/mock-logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
}
