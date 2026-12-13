"use client";

// Central fetch wrapper for the Express API.
// - attaches the Supabase Bearer token (auth mechanism) + cookies
// - 401 → signs out of Supabase, then redirects to /login?reason=session
//        (no redirect when already on /login — avoids loops)
// - 403 → redirects to /unauthorized
// - surfaces a toast on failure via the registered toast handler
//
// credentials:"include" is kept because the backend CORS uses
// credentials:true with explicit origins; the Bearer token is what
// actually authenticates.

import { getSupabase } from "@/lib/supabase/client";

// NEXT_PUBLIC_API_URL is the API origin (no /api/v1). Normalize so a trailing
// slash or an accidental /api/v1 suffix can't produce a double path.
const API_URL = `${(process.env.NEXT_PUBLIC_API_URL ?? "")
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "")}/api/v1`;

type ToastFn = (title: string, tone?: "mint" | "electric" | "rose") => void;

let toastHandler: ToastFn | null = null;

export function registerToastHandler(fn: ToastFn | null) {
  toastHandler = fn;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function redirectTo(path: string) {
  if (typeof window === "undefined") return;
  if (window.location.pathname === path.split("?")[0]) return;
  // Full reload prevents stale client state after auth changes.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = path;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { toastOnError?: boolean }
): Promise<T> {
  const { toastOnError = true, headers: initHeaders, ...rest } = init ?? {};
  let res: Response;
  try {
    // Attach the Supabase access token — the Bearer token is the auth
    // mechanism for every API call.
    let token: string | null = null;
    const sb = getSupabase();
    if (sb) {
      const { data } = await sb.auth.getSession();
      token = data.session?.access_token ?? null;
    }
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: {
        ...(rest.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(initHeaders ?? {}),
      },
      ...rest,
    });
  } catch {
    if (toastOnError) toastHandler?.("Network error. Check your connection.", "rose");
    throw new ApiError("Network error", 0);
  }

  if (res.status === 401) {
    const sb = getSupabase();
    if (sb) {
      // Clear the dead session before sending the user back to login.
      await sb.auth.signOut().catch(() => {});
    }
    redirectTo("/login?reason=session");
    throw new ApiError("Unauthenticated", 401);
  }
  if (res.status === 403) {
    redirectTo("/unauthorized");
    throw new ApiError("Forbidden", 403);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    if (toastOnError) toastHandler?.(message, "rose");
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}
