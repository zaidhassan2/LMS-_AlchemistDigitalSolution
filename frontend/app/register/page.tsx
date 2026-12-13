"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { registerAccountSchema } from "@/lib/validation/schemas";
import * as authApi from "@/lib/api/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { SegmentedControl } from "@/components/ui/Tabs";
import { Input } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  void router;

  const [role, setRole] = useState<"student" | "instructor">("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const setError = (key: string) => (msg: string) =>
    setErrors((prev) => ({ ...prev, [key]: msg }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const parsed = registerAccountSchema.safeParse({
      full_name: fullName,
      email,
      phone,
      password,
      confirm_password: confirmPassword,
      role,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});

    setSubmitting(true);
    const result = await authApi.register({
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
      role: parsed.data.role,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setDone(true);
  };

  const next = searchParams.get("next");
  const loginHref =
    next && next.startsWith("/") && !next.startsWith("//")
      ? `/login?next=${encodeURIComponent(next)}`
      : "/login";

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
              Join a batch or teach the next cohort.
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
          {done ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-[26px] font-semibold text-ink">
                  Account created
                </h2>
                <p className="text-[15px] text-muted mt-2">
                  Your {role === "instructor" ? "instructor" : "student"} account
                  is ready. Sign in with your email and password to continue.
                </p>
              </div>
              <Link href={loginHref} className="block">
                <Button variant="volt" fullWidth size="lg">
                  Go to sign in
                </Button>
              </Link>
            </div>
          ) : !isSupabaseConfigured() ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-[26px] font-semibold text-ink">
                  Create account
                </h2>
                <p className="text-[15px] text-muted mt-1">
                  Registration is available on the live site.
                </p>
              </div>
              <Link href={loginHref} className="block">
                <Button variant="volt" fullWidth size="lg">
                  Back to sign in
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-[26px] font-semibold text-ink">
                  Create account
                </h2>
                <p className="text-[15px] text-muted mt-1">
                  Students and instructors can self-register. Admin accounts are
                  created by the academy only.
                </p>
              </div>

              <SegmentedControl
                value={role}
                onChange={(v) => setRole(v as "student" | "instructor")}
                options={[
                  { value: "student", label: "Student" },
                  { value: "instructor", label: "Instructor" },
                ]}
              />

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Full name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={errors.full_name}
                />
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                />
                <Input
                  label="Phone number"
                  type="tel"
                  autoComplete="tel"
                  placeholder="03XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                />
                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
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
                <Input
                  label="Confirm password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={errors.confirm_password}
                />

                {formError && (
                  <p role="alert" className="text-[14px] font-medium text-rose">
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
                    ? "Creating account…"
                    : `Create ${role} account`}
                </Button>
              </form>
            </div>
          )}

          <div className="pt-6 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <Link
              href={loginHref}
              className="font-semibold text-electric hover:underline"
            >
              Already have an account? Sign in
            </Link>
            <span className="text-muted">Johar Town Campus · Lahore</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas" aria-busy="true" />
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
