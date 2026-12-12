"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Real Supabase Auth client. Returns null when env vars are missing so the
// app can fall back to the mock session/demo mode for local UI work.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey);
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured() || !url || !anonKey) return null;
  if (!client) client = createBrowserClient(url, anonKey);
  return client;
}

export const API_BASE = `${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/v1`;
