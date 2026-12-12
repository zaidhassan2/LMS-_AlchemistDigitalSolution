// UI guards are for user experience only.
// Real enforcement = Supabase RLS + backend API checks.

import { NextRequest, NextResponse } from "next/server";
import {
  decodeSessionCookie,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/permissions";

const PUBLIC_PREFIXES = [
  "/",
  "/login",
  "/verify",
  "/unauthorized",
  "/_next",
  "/api",
  "/favicon",
];

function isPublic(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some(
    (p) => p !== "/" && (pathname === p || pathname.startsWith(`${p}/`))
  );
}

function roleHome(role: string): string {
  return ROLE_HOME[role as keyof typeof ROLE_HOME] ?? "/login";
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = decodeSessionCookie(req.cookies.get(SESSION_COOKIE)?.value);

  // Logged-in users should not see the login page.
  if (pathname === "/login" || pathname === "/login/") {
    if (session) {
      const next = req.nextUrl.searchParams.get("next");
      const target =
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : roleHome(session.role);
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  const allowedPrefixes =
    session.role === "admin"
      ? ["/admin", "/instructor"]
      : session.role === "instructor"
      ? ["/instructor"]
      : ["/student"];

  const permitted = allowedPrefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!permitted) {
    // Wrong role for this area → 403 page
    if (pathname.startsWith("/admin") || pathname.startsWith("/instructor") || pathname.startsWith("/student")) {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
    // Any other authenticated route → own dashboard
    return NextResponse.redirect(new URL(roleHome(session.role), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|pdf|zip)$).*)",
  ],
};
