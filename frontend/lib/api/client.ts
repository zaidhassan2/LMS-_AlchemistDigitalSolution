"use client";

// Central fetch wrapper for the future real API.
// - attaches cookies automatically (session cookie is httpOnly)
// - 401 → clears session and redirects to /login
// - 403 → redirects to /unauthorized
// - surfaces a toast on failure via the registered toast handler

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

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
  const { toastOnError = true, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) },
      ...rest,
    });
  } catch {
    if (toastOnError) toastHandler?.("Network error. Check your connection.", "rose");
    throw new ApiError("Network error", 0);
  }

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new ApiError("Unauthenticated", 401);
  }
  if (res.status === 403) {
    if (typeof window !== "undefined") {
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
