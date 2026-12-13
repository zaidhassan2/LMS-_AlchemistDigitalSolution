"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  Batch,
  Certificate,
  Payment,
  Profile,
} from "@/lib/types";
import {
  listPublicCertificateCodes,
  verifyCertificate,
} from "@/lib/api/certificates";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";
import { formatPKR } from "@/lib/utils";

export function VerifyForm({
  initialCode = "",
  compact = false,
  leftHeader,
}: {
  initialCode?: string;
  compact?: boolean;
  leftHeader?: React.ReactNode;
}) {
  const [query, setQuery] = useState(initialCode);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Certificate | null>(null);
  const [sampleCodes, setSampleCodes] = useState<string[]>([]);

  useEffect(() => {
    listPublicCertificateCodes().then(setSampleCodes).catch(() => {});
  }, []);

  const handleLookup = async (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) {
      setError("Enter a certificate ID such as FGL-2026-0418.");
      setChecked(false);
      setResult(null);
      return;
    }
    if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) {
      setError("Format must match FGL-YYYY-NNNN (e.g. FGL-2026-0418).");
      setChecked(false);
      setResult(null);
      return;
    }
    setError("");
    setLoading(true);
    const found = await verifyCertificate(cleaned).catch(() => null);
    setLoading(false);
    setResult(found);
    setChecked(true);
  };

  useEffect(() => {
    if (!initialCode) return;
    void handleLookup(initialCode);
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleLookup(query);
  };

  const handleCopy = () => {
    if (!result) return;
    const url = `${window.location.origin}/verify/${result.certificate_code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left 7 columns: title, input, sample IDs */}
      <div className="lg:col-span-7 space-y-5">
        {leftHeader}

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-start sm:items-end gap-3"
        >
          <div className="flex-1 w-full">
            <Input
              label="Certificate ID"
              hideLabel={compact}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter certificate ID (e.g. FGL-2026-0418)"
              error={error}
            />
          </div>
          <Button
            type="submit"
            variant="ink"
            size="md"
            className="w-full sm:w-auto shrink-0"
            disabled={loading}
          >
            <Search size={17} strokeWidth={1.75} />
            {loading ? "Checking…" : "Verify ID"}
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[14px] text-text">
          <span className="font-medium text-muted">Sample IDs:</span>
          {sampleCodes.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setQuery(code);
                setError("");
                void handleLookup(code);
              }}
              className="rounded-pill bg-surface border border-line px-3.5 py-1.5 text-[14px] font-semibold text-ink hover:border-electric hover:text-electric transition-colors"
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Right 5 columns: real academy photo + live Verified preview card */}
      <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-4">
        <div className="w-full rounded-panel bg-surface p-5 border border-line">
          <div className="relative w-full h-40 rounded-[14px] overflow-hidden mb-4 border border-line">
            <Image
              src="/images/verify-grad.jpg"
              alt="Forgeline Academy cohort graduates reviewing projects"
              fill
              sizes="(max-width: 1024px) 100vw, 420px"
              className="object-cover"
            />
          </div>

          {checked && !result ? (
            <div className="rounded-row bg-rose-bg p-4 flex items-start gap-3 text-ink">
              <ShieldAlert
                size={20}
                strokeWidth={1.75}
                className="text-rose shrink-0 mt-0.5"
              />
              <div>
                <p className="font-semibold text-[16px]">
                  No certificate found for &ldquo;{query.trim().toUpperCase()}
                  &rdquo;
                </p>
                <p className="text-[14px] text-text mt-1">
                  Double-check the printed ID or contact the Johar Town
                  admissions desk.
                </p>
              </div>
            </div>
          ) : result ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-volt px-3.5 py-1 text-[14px] font-bold text-ink">
                  <CheckCircle2 size={15} strokeWidth={2} />
                  Verified
                </span>
                <span className="text-[14px] font-semibold text-muted">
                  Live lookup
                </span>
              </div>

              <h3 className="font-display text-[20px] font-bold text-ink">
                {result.student_name}
              </h3>
              <p className="text-[16px] text-text">
                <strong className="text-ink">{result.course_title}</strong> ·{" "}
                {result.batch_name}
              </p>
              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
                <span>ID: {result.certificate_code}</span>
                <span>Issued {result.issue_date}</span>
              </div>
              <div className="flex gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  <Copy size={14} strokeWidth={1.75} />
                  Copy link
                </Button>
                <Button
                  variant="electric"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `/verify/${result.certificate_code}`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                >
                  <Download size={14} strokeWidth={1.75} />
                  Open public page
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-[14px] text-muted text-center py-4">
              Enter a certificate ID to run a live lookup.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function CertificatePreview({
  certificate,
  onCopyLink,
}: {
  certificate: Certificate;
  onCopyLink?: (url: string) => void;
}) {
  const handleCopy = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/verify/${certificate.certificate_code}`
        : `/verify/${certificate.certificate_code}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    onCopyLink?.(url);
  };

  return (
    <div className="rounded-panel bg-surface border-4 border-electric p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-line">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-mark.svg"
            alt="Forgeline Academy"
            className="w-8 h-8 rounded-[10px]"
          />
          <span className="font-display text-[18px] font-bold text-ink">
            Forgeline Academy
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-volt text-ink px-3.5 py-1 text-[13px] font-bold">
          <CheckCircle2 size={15} strokeWidth={2} />
          Verified · {certificate.certificate_code}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center py-8">
        <div>
          <p className="text-[13px] uppercase tracking-[0.06em] font-semibold text-muted mb-2">
            Certificate of Completion
          </p>
          <h3 className="font-display text-[clamp(1.5rem,2.6vw,2.25rem)] font-bold text-ink leading-tight">
            {certificate.student_name}
          </h3>
          <p className="text-[16px] text-text mt-3">
            Has completed all required modules, graded studio projects, and
            live assessments for{" "}
            <strong className="text-ink">{certificate.course_title}</strong>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-line">
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Batch
              </div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">
                {certificate.batch_name}
              </div>
            </div>
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Issue date
              </div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">
                {certificate.issue_date}
              </div>
            </div>
            <div>
              <div className="text-[12px] uppercase tracking-[0.06em] text-muted">
                Standing
              </div>
              <div className="text-[14px] font-semibold text-electric mt-0.5">
                {certificate.grade}
              </div>
            </div>
          </div>
        </div>

        {/* Crisp SVG QR + Seal Slot */}
        <div className="flex flex-col items-center gap-2 rounded-widget bg-canvas p-4 border border-line shrink-0">
          <svg
            width="92"
            height="92"
            viewBox="0 0 92 92"
            fill="none"
            aria-label={`QR verification code for ${certificate.certificate_code}`}
          >
            <rect width="92" height="92" rx="10" fill="#FFFFFF" />
            <rect x="10" y="10" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="17" y="17" width="8" height="8" fill="#2F5BFF" />
            <rect x="60" y="10" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="67" y="17" width="8" height="8" fill="#0E0E10" />
            <rect x="10" y="60" width="22" height="22" rx="3" stroke="#0E0E10" strokeWidth="4" />
            <rect x="17" y="67" width="8" height="8" fill="#0E0E10" />
            <rect x="40" y="14" width="10" height="10" fill="#0E0E10" />
            <rect x="40" y="34" width="12" height="12" fill="#2F5BFF" />
            <rect x="58" y="42" width="10" height="10" fill="#0E0E10" />
            <rect x="40" y="56" width="14" height="10" fill="#0E0E10" />
            <rect x="64" y="62" width="16" height="16" fill="#FFE11A" />
          </svg>
          <span className="text-[11px] font-mono font-bold text-ink">
            {certificate.certificate_code}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-line no-print">
        <div className="text-[14px] text-muted">
          Lead Instructor:{" "}
          <strong className="text-ink">{certificate.instructor_name}</strong> ·
          Johar Town Campus, Lahore
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
          >
            <Copy size={15} strokeWidth={1.75} />
            Copy verify link
          </Button>
          <Button
            variant="electric"
            size="sm"
            onClick={() => window.print()}
          >
            <Download size={15} strokeWidth={1.75} />
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ReceiptView({
  payment,
  student,
  batch,
}: {
  payment: Payment;
  student: Profile;
  batch?: Batch;
}) {
  return (
    <div className="rounded-widget bg-canvas p-5 border border-line space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
        <div>
          <p className="text-[12px] uppercase tracking-[0.06em] text-muted font-semibold">
            Official Fee Receipt
          </p>
          <p className="font-display text-[18px] font-bold text-ink">
            {payment.receipt_no}
          </p>
        </div>
        <StatusPill
          tone={
            payment.status === "Paid"
              ? "mint"
              : payment.status === "Installment plan"
              ? "butter"
              : "rose"
          }
        >
          {payment.status}
        </StatusPill>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[14px]">
        <div>
          <span className="text-muted block text-[12px]">Student</span>
          <strong className="text-ink">{student.full_name}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Batch</span>
          <strong className="text-ink">{batch?.name ?? "Web Dev — Batch 04"}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Plan</span>
          <strong className="text-ink">{payment.instalment_label}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Paid date</span>
          <strong className="text-ink">{payment.paid_at ?? "Pending"}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Amount paid</span>
          <strong className="text-mint">{formatPKR(payment.paid_pkr)}</strong>
        </div>
        <div>
          <span className="text-muted block text-[12px]">Balance due</span>
          <strong className="text-ink">{formatPKR(payment.due_pkr)}</strong>
        </div>
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between no-print">
        <span className="text-[12px] text-muted">
          Forgeline Academy · Johar Town, Lahore
        </span>
        <Button variant="ink" size="sm" onClick={() => window.print()}>
          <Printer size={15} strokeWidth={1.75} />
          Print receipt
        </Button>
      </div>
    </div>
  );
}
