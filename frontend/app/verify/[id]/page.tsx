"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { verifyCertificate } from "@/lib/api/certificates";
import { Certificate } from "@/lib/types";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import {
  CertificatePreview,
  VerifyForm,
} from "@/components/domain/CertificateAndReceipt";

type LookupState = "loading" | "invalid" | "notfound" | "found";

export default function VerifyCertificatePage() {
  const params = useParams<{ id: string }>();
  const code = decodeURIComponent(params.id ?? "");
  const [state, setState] = useState<LookupState>("loading");
  const [cert, setCert] = useState<Certificate | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cleaned = code.trim().toUpperCase();
      if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) {
        if (!cancelled) setState("invalid");
        return;
      }
      const found = await verifyCertificate(cleaned).catch(() => null);
      if (cancelled) return;
      if (found) {
        setCert(found);
        setState("found");
      } else {
        setState("notfound");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <LandingFrame>
      <LandingNav />

      <main className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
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
              Public lookup for Forgeline Academy graduate credentials.
            </p>
          </div>
        </div>

        <VerifyForm initialCode={code} />

        {state === "loading" && (
          <div className="rounded-widget bg-surface border border-line p-6 animate-pulse h-40" />
        )}

        {state === "invalid" && (
          <div className="rounded-widget bg-rose-bg p-5 flex items-start gap-3">
            <ShieldAlert
              size={22}
              strokeWidth={1.75}
              className="text-rose shrink-0 mt-0.5"
            />
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Invalid certificate format
              </h2>
              <p className="text-[15px] text-text mt-1">
                Certificate IDs look like FGL-2026-0418. Check the ID printed
                on the certificate and try again.
              </p>
            </div>
          </div>
        )}

        {state === "notfound" && (
          <div className="rounded-widget bg-rose-bg p-5 flex items-start gap-3">
            <ShieldAlert
              size={22}
              strokeWidth={1.75}
              className="text-rose shrink-0 mt-0.5"
            />
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-ink">
                Certificate not found
              </h2>
              <p className="text-[15px] text-text mt-1">
                No certificate matches &ldquo;{code.toUpperCase()}&rdquo;. It
                may be mistyped or still being issued — contact the Johar Town
                admissions desk.
              </p>
            </div>
          </div>
        )}

        {state === "found" && cert && (
          <div className="pt-2">
            <CertificatePreview certificate={cert} />
          </div>
        )}
      </main>
    </LandingFrame>
  );
}
