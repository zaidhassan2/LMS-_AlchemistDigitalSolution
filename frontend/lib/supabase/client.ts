"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Real Supabase Auth client. Env vars are required — see next.config.mjs,
// which fails the production build (or shows a config-error page in dev)
// when they are missing.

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
