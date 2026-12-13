import { apiFetch, ApiError } from "./client";
import { Session } from "@/lib/auth/session";
import { Profile, Role } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";

// Auth service — Supabase Auth (email+password) + Bearer token to the
// Express API. There is no mock mode.

export async function getSessionProfile(): Promise<{
  user: Session;
  profile: Profile;
} | null> {
  const sb = getSupabase();
  if (!sb) return null;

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
  if (!sb) {
    return { ok: false, error: "Authentication is not configured." };
  }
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

export async function register(payload: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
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
}
