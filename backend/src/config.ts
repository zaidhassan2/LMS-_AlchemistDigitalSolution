import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  supabaseUrl: required("SUPABASE_URL"),
  supabaseAnonKey: required("SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:3000",
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
    max: Number(process.env.RATE_LIMIT_MAX ?? 300),
    authMax: Number(process.env.RATE_LIMIT_AUTH_MAX ?? 20),
    verifyMax: Number(process.env.RATE_LIMIT_VERIFY_MAX ?? 30),
  },
  // "supabase" (default): verify JWT via auth.getUser (production).
  // "local-jwt": verify HS256 JWT locally with SUPABASE_JWT_SECRET — for
  // local dev against a self-hosted PostgREST stack. NEVER use in production.
  authMode: (process.env.AUTH_MODE ?? "supabase") as "supabase" | "local-jwt",
  jwtSecret: process.env.SUPABASE_JWT_SECRET ?? "",
  // When using a bare PostgREST container (no /rest/v1 prefix, no GoTrue),
  // set POSTGREST_BARE=1 so supabase-js URLs are rewritten.
  postgrestBare: process.env.POSTGREST_BARE === "1",
  // "supabase" (default) | "local" — local stores uploads on disk and serves
  // HMAC-signed URLs, for dev stacks without Supabase Storage.
  storageMode: (process.env.STORAGE_MODE ?? "supabase") as "supabase" | "local",
} as const;

// Production guard: real Supabase Auth + Storage are mandatory. The mock/
// local modes exist for development only and must never reach production.
if (process.env.NODE_ENV === "production") {
  if (config.authMode !== "supabase" || config.storageMode !== "supabase") {
    throw new Error(
      `Production requires AUTH_MODE=supabase and STORAGE_MODE=supabase ` +
        `(got AUTH_MODE=${config.authMode}, STORAGE_MODE=${config.storageMode}).`
    );
  }
  console.log(
    `[config] modes active — auth=${config.authMode} storage=${config.storageMode}`
  );
} else {
  console.log(
    `[config] modes active — auth=${config.authMode} storage=${config.storageMode} (dev)`
  );
}
