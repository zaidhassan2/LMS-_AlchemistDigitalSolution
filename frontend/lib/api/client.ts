"use client";

// Central fetch wrapper for the future real API.
// - attaches cookies automatically (session cookie is httpOnly)
// - 401 → clears session and redirects to /login
// - 403 → redirects to /unauthorized
// - surfaces a toast on failure via the registered toast handler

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

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { toastOnError?: boolean }
): Promise<T> {
  const { toastOnError = true, headers: initHeaders, ...rest } = init ?? {};
  let res: Response;
  try {
    // Real mode: attach the Supabase access token. Mock mode sends none.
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
    if (typeof window !== "undefined") {
      // Full reload prevents stale client state after a rejected token.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }
    throw new ApiError("Unauthenticated", 401);
  }
  if (res.status === 403) {
    if (typeof window !== "undefined") {
      // Full reload prevents stale client state after a forbidden response.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/unauthorized";
    }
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

export function apiDelay(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
