// Mint Supabase-style JWTs for the local dev stack (AUTH_MODE=local-jwt).
// These are the SAME tokens GoTrue would issue: HS256 signed with the dev
// JWT secret, `role: authenticated`, `sub: <uuid>`, `app_metadata.role`.
// Never use this against a real project: the production secret is unknown.
const jwt = require("/home/zaidhassan/Documents/LMS/backend/node_modules/jsonwebtoken");

const SECRET =
  process.env.SUPABASE_JWT_SECRET ||
  "local-dev-jwt-secret-change-me-0123456789";

// Seeded users (see scripts/seed.ts). Deterministic ids from the seed.
const USERS = {
  admin: { id: "a0000000-0000-4000-8000-000000000001", email: "admin@forgeline.test", name: "admin" },
  instructor: { id: "a0000000-0000-4000-8000-000000000002", email: "instructor@forgeline.test", name: "instructor" },
  instructor2: { id: "a0000000-0000-4000-8000-000000000003", email: "fatima.nazir@forgeline.test", name: "fatima.nazir" },
  student: { id: "a0000000-0000-4000-8000-000000000004", email: "student@forgeline.test", name: "student" },
  student2: { id: "a0000000-0000-4000-8000-000000000005", email: "mahnoor.khalid@forgeline.test", name: "mahnoor.khalid" },
  student3: { id: "a0000000-0000-4000-8000-000000000006", email: "usman.ali@forgeline.test", name: "usman.ali" },
  student4: { id: "a0000000-0000-4000-8000-000000000007", email: "hira.shah@forgeline.test", name: "hira.shah" },
};

function mint(sub, role, opts = {}) {
  const now = Math.floor(Date.now() / 1000);
  return jwt.sign(
    {
      sub,
      role: "authenticated",
      aud: "authenticated",
      app_metadata: { role },
      user_metadata: { role: opts.userRole || role },
      iat: now - (opts.age || 0),
      exp: now + (opts.ttl == null ? 3600 : opts.ttl),
    },
    SECRET,
    { algorithm: "HS256" }
  );
}

function tokens() {
  const out = {};
  for (const [k, u] of Object.entries(USERS)) out[k] = mint(u.id, u.name === "admin" ? "admin" : u.name.startsWith("instructor") || u.name.startsWith("fatima") ? "instructor" : "student");
  return out;
}

module.exports = { SECRET, USERS, mint, tokens, jwt };
