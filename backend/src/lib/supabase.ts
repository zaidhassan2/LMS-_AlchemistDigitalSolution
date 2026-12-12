import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";

// Bare PostgREST serves tables at "/" while supabase-js always prefixes
// "/rest/v1/". This fetch shim rewrites the prefix for local dev stacks.
const bareFetch: typeof fetch | undefined = config.postgrestBare
  ? (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const rewritten = url.replace(/\/rest\/v1\//, "/");
      return fetch(rewritten, init);
    }
  : undefined;

const clientOptions = {
  auth: { autoRefreshToken: false, persistSession: false },
  ...(bareFetch ? { global: { fetch: bareFetch } } : {}),
};

// Service-role client: bypasses RLS. ONLY for privileged actions —
// creating auth users, issuing certificates, signing private URLs,
// public verify lookups. Never expose rows through it for normal reads.
export const serviceClient: SupabaseClient = createClient(
  config.supabaseUrl,
  config.supabaseServiceRoleKey,
  clientOptions
);

// Per-request client authenticated with the CALLER's JWT so Postgres RLS
// applies to every query. All normal data access goes through this.
export function userClient(accessToken: string): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    ...clientOptions,
    global: {
      ...clientOptions.global,
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}
