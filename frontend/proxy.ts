// UI guards are for user experience only.
// Real enforcement = Supabase RLS + backend API checks.
//
// Next.js 16 proxy convention (formerly middleware).
// Two session modes:
//  - REAL: Supabase Auth session cookies, verified via @supabase/ssr.
//    Role comes from app_metadata.
//  - MOCK: signed fl_session cookie (demo mode when Supabase env is absent).

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  decodeSessionCookie,
  SESSION_COOKIE,
  type SessionRole,
} from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/permissions";

const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/verify",
  "/unauthorized",
  "/_next",
  "/api",
  "/favicon",
];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const REAL_AUTH = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function isPublic(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some(
    (p) => p !== "/" && (pathname === p || pathname.startsWith(`${p}/`))
  );
}

function roleHome(role: string): string {
  return ROLE_HOME[role as keyof typeof ROLE_HOME] ?? "/login";
}

function allowedPrefixesFor(role: SessionRole): string[] {
  if (role === "admin") return ["/admin", "/instructor"];
  if (role === "instructor") return ["/instructor"];
  return ["/student"];
}

function guard(
  req: NextRequest,
  session: { role: SessionRole } | null
): { redirect?: string; allow: boolean } {
  const { pathname, search } = req.nextUrl;

  // Logged-in users should not see auth pages.
  if (pathname === "/login" || pathname === "/register") {
    if (session) {
      const next = req.nextUrl.searchParams.get("next");
      return {
        redirect:
          next && next.startsWith("/") && !next.startsWith("//")
            ? next
            : roleHome(session.role),
        allow: false,
      };
    }
    return { allow: true };
  }

  if (isPublic(pathname)) return { allow: true };

  if (!session) {
    return {
      redirect: `/login?next=${encodeURIComponent(pathname + search)}`,
      allow: false,
    };
  }

  const permitted = allowedPrefixesFor(session.role).some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (permitted) return { allow: true };

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/instructor") ||
    pathname.startsWith("/student")
  ) {
    return { redirect: "/unauthorized", allow: false };
  }
  return { redirect: roleHome(session.role), allow: false };
}

export async function proxy(req: NextRequest) {
  if (REAL_AUTH && SUPABASE_URL && SUPABASE_ANON_KEY) {
    let role: SessionRole | null = null;

    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll() {
          // Cookie refresh is handled by the browser client; middleware only
          // needs to read the session for UX redirects.
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const r = user.app_metadata?.role;
      role = r === "admin" || r === "instructor" || r === "student" ? r : "student";
    }

    const result = guard(req, role ? { role } : null);
    if (result.redirect) {
      return NextResponse.redirect(new URL(result.redirect, req.url));
    }
    return NextResponse.next();
  }

  // Mock/demo mode.
  const session = decodeSessionCookie(req.cookies.get(SESSION_COOKIE)?.value);
  const result = guard(
    req,
    session ? { role: session.role as SessionRole } : null
  );
  if (result.redirect) {
    return NextResponse.redirect(new URL(result.redirect, req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|pdf|zip)$).*)",
  ],
};
