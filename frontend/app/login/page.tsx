"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Role } from "@/lib/types";
import { DEMO_CREDENTIALS } from "@/lib/auth/demo";
import { loginSchema } from "@/lib/validation/schemas";
import * as authApi from "@/lib/api/auth";
import { SegmentedControl } from "@/components/ui/Tabs";
import { Input } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  instructor: "/instructor",
  admin: "/admin",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const SHOW_DEMO = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS === "true";

  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState(
    SHOW_DEMO ? DEMO_CREDENTIALS.student.email : ""
  );
  const [password, setPassword] = useState(
    SHOW_DEMO ? DEMO_CREDENTIALS.student.password : ""
  );
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSwitch = (nextRole: Role) => {
    setRole(nextRole);
    if (SHOW_DEMO) {
      setEmail(DEMO_CREDENTIALS[nextRole].email);
      setPassword(DEMO_CREDENTIALS[nextRole].password);
    }
    setEmailError("");
    setPasswordError("");
    setFormError("");
  };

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
                {SHOW_DEMO
                  ? "Switch role below to pre-fill demo credentials."
                  : "Enter the email and password for your account."}
              </p>
            </div>

            {SHOW_DEMO && (
              <SegmentedControl
                value={role}
                onChange={handleRoleSwitch}
                options={[
                  { value: "student", label: "Student" },
                  { value: "instructor", label: "Instructor" },
                  { value: "admin", label: "Admin" },
                ]}
              />
            )}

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
                {submitting
                  ? "Signing in…"
                  : SHOW_DEMO
                  ? `Sign in as ${role}`
                  : "Sign in"}
              </Button>
            </form>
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
                href="/verify/FGL-2026-0418"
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
