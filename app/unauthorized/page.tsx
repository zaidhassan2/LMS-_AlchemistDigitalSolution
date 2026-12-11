"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import { Button } from "@/components/ui/Button";

export default function UnauthorizedPage() {
  return (
    <LandingFrame>
      <LandingNav />
      <main className="rounded-panel bg-lilac-bg p-8 sm:p-12 flex flex-col items-center text-center gap-5">
        <span className="w-14 h-14 rounded-pill bg-rose-bg text-rose inline-flex items-center justify-center">
          <ShieldAlert size={26} strokeWidth={1.75} />
        </span>
        <div className="space-y-2">
          <h1 className="font-display font-semibold text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink">
            You don&apos;t have access to this area
          </h1>
          <p className="text-[16px] text-text max-w-[46ch]">
            This page is restricted to a different portal role. Sign in with the
            matching account or head back to your dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/login">
            <Button variant="electric">Switch account</Button>
          </Link>
          <Link href="/">
            <Button variant="outline">Back to academy home</Button>
          </Link>
        </div>
      </main>
    </LandingFrame>
  );
}
