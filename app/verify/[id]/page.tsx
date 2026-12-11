"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CERTIFICATES } from "@/lib/mock-data";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import {
  CertificatePreview,
  VerifyForm,
} from "@/components/domain/CertificateAndReceipt";

export default function VerifyCertificatePage() {
  const params = useParams<{ id: string }>();
  const code = decodeURIComponent(params.id ?? "FGL-2026-0418");
  const matched = CERTIFICATES.find(
    (c) => c.certificate_code.toUpperCase() === code.toUpperCase()
  );

  return (
    <LandingFrame>
      <LandingNav />

      <main className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-electric hover:underline mb-3"
            >
              <ArrowLeft size={16} strokeWidth={1.75} />
              <span>Back to Forgeline Academy</span>
            </Link>
            <h1 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
              Certificate Verification
            </h1>
            <p className="text-[16px] text-text mt-1">
              Public lookup for Forgeline Academy graduate credentials.
            </p>
          </div>
        </div>

        <VerifyForm initialCode={code} />

        {matched && (
          <div className="pt-2">
            <CertificatePreview certificate={matched} />
          </div>
        )}
      </main>
    </LandingFrame>
  );
}
