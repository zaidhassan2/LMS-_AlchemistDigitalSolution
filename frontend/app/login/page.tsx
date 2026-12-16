"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Role } from "@/lib/types";
import { loginSchema } from "@/lib/validation/schemas";
import * as authApi from "@/lib/api/auth";
import { Input } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  instructor: "/instructor",
  admin: "/admin",
};

// Demo/seeded accounts — all share ONE password. Fill in DEMO_PASSWORD with
// the seed password (SEED_PASSWORD used when running scripts/seed.ts); the
// password row is hidden until it is set here.
const DEMO_PASSWORD = "";
const DEMO_ACCOUNTS: { role: string; email: string }[] = [
  { role: "Admin", email: "admin@forgeline.test" },
  { role: "Instructor", email: "instructor@forgeline.test" },
  { role: "Student", email: "student@forgeline.test" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email") setEmailError(issue.message);
        if (issue.path[0] === "password") setPasswordError(issue.message);
      }
      return;
    }
    setEmailError("");
    setPasswordError("");

    setSubmitting(true);
    const result = await authApi.login({
      role,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (!result.ok) {
      // Generic message — never reveal which field failed.
      setFormError(result.error || "Email or password is incorrect.");
      return;
    }

    const next = searchParams.get("next");
    const actualRole = result.role ?? role;
    const target =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : ROLE_HOME[actualRole];
    // Full reload so the app provider re-bootstraps with the new session.
    window.location.href = target;
    void router;
  };

  return (
    <div className="min-h-screen bg-canvas p-4 sm:p-6 lg:p-10 flex items-center justify-center">
      <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left --electric panel */}
        <div
          data-surface="electric"
          className="lg:col-span-6 rounded-frame bg-electric text-white p-8 sm:p-10 flex flex-col justify-between overflow-visible"
        >
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-white/85 hover:text-volt mb-8"
            >
              <ArrowLeft size={16} strokeWidth={1.75} />
              <span>Back to academy home</span>
            </Link>

            <div className="flex items-center gap-2.5 mb-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-mark-volt.svg"
                alt="Forgeline Academy"
                className="w-9 h-9 rounded-[10px] shrink-0"
              />
              <span className="font-display text-[20px] font-bold text-white">
                Forgeline
              </span>
            </div>

            <h1 className="font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold leading-tight text-white">
              One portal for lessons, fees and batch updates.
            </h1>
          </div>

          <div className="pt-8">
            <div className="relative w-full h-52 rounded-[20px] overflow-hidden border-2 border-white/25">
              <Image
                src="/images/campus-studio.jpg"
                alt="Forgeline Academy learners collaborating on laptops"
                fill
                sizes="(max-width: 1024px) 100vw, 460px"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right white form panel */}
        <div className="lg:col-span-6 rounded-frame bg-surface p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <h2 className="font-heading text-[26px] font-semibold text-ink">
                Sign in to portal
              </h2>
              <p className="text-[15px] text-muted mt-1">
                Enter the email and password for your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
              />
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={passwordError}
                  className="pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-[34px] w-9 h-9 rounded-pill text-muted hover:text-ink inline-flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff size={17} strokeWidth={1.75} />
                  ) : (
                    <Eye size={17} strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-[14px] font-medium text-rose"
                >
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                variant="volt"
                fullWidth
                size="lg"
                disabled={submitting}
              >
                {submitting ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            <div className="rounded-row bg-canvas border border-line p-4 space-y-2.5">
              <p className="text-[13px] font-semibold text-ink">
                Demo accounts
              </p>
              <ul className="space-y-1.5">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.email} className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="text-muted">{a.role}</span>
                    <button
                      type="button"
                      onClick={() => setEmail(a.email)}
                      className="font-semibold text-electric hover:underline truncate"
                    >
                      {a.email}
                    </button>
                  </li>
                ))}
              </ul>
              {DEMO_PASSWORD && (
                <p className="text-[12px] text-muted pt-1 border-t border-line">
                  Password for all demo accounts:{" "}
                  <span className="font-semibold text-ink">{DEMO_PASSWORD}</span>
                </p>
              )}
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link
                href="/register"
                className="font-semibold text-electric hover:underline"
              >
                Create account
              </Link>
              <Link
                href="/verify"
                className="font-semibold text-electric hover:underline"
              >
                Verify a certificate
              </Link>
            </div>
            <span className="text-muted">Johar Town Campus · Lahore</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
