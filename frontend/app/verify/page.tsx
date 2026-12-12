"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import { VerifyForm } from "@/components/domain/CertificateAndReceipt";

export default function VerifyIndexPage() {
  return (
    <LandingFrame>
      <LandingNav />
      <main className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 space-y-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline mb-3 py-2 -my-2"
          >
            <ArrowLeft size={16} strokeWidth={1.75} />
            <span>Back to Forgeline Academy</span>
          </Link>
          <h1 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
            Certificate Verification
          </h1>
          <p className="text-[16px] text-text mt-1">
            Enter a Forgeline certificate ID to verify graduate credentials.
          </p>
        </div>

        <VerifyForm />
      </main>
    </LandingFrame>
  );
}
