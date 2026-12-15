"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { registerAccountSchema } from "@/lib/validation/schemas";
import * as authApi from "@/lib/api/auth";
import * as analyticsApi from "@/lib/api/analytics";
import { Input, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/Tabs";
import { StatusPill } from "@/components/ui/Badges";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  void router;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"student" | "instructor">("student");
  const [note, setNote] = useState("");
  const [courseTitle, setCourseTitle] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const courseSlug = searchParams.get("course");

  // ?course=<slug> from the landing page — show an "Applying for" chip and
  // prepend the interest line to the signup note.
  useEffect(() => {
    if (!courseSlug) return;
    let cancelled = false;
    analyticsApi
      .getPublicCatalog()
      .then((cat) => {
        if (cancelled) return;
        const c = cat.courses.find((x) => x.slug === courseSlug);
        if (c) setCourseTitle(c.title);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [courseSlug]);

  const effectiveNote = () => {
    const base = note.trim();
    if (!courseTitle) return base || undefined;
    const prefix = `Interested in: ${courseTitle}`;
    return base ? `${prefix} — ${base}` : prefix;
  };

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
      note: effectiveNote(),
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
      note: parsed.data.note,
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
                  Request received
                </h2>
                <p className="text-[15px] text-muted mt-2">
                  Your {role} account request is waiting for admin approval.
                  You&apos;ll get an email once it&apos;s reviewed — you can
                  sign in after approval.
                </p>
              </div>
              <Link href="/login" className="block">
                <Button variant="volt" fullWidth size="lg">
                  Back to sign in
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-[26px] font-semibold text-ink">
                  Create your account
                </h2>
                <p className="text-[15px] text-muted mt-1">
                  Request a student or instructor account — an admin reviews
                  every request before sign-in is enabled.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-[14px] font-semibold text-ink">
                    I want to join as
                  </p>
                  {courseTitle && (
                    <div>
                      <StatusPill tone="electric">
                        Applying for: {courseTitle}
                      </StatusPill>
                    </div>
                  )}
                  <SegmentedControl
                    value={role}
                    onChange={setRole}
                    options={[
                      { value: "student", label: "Student" },
                      { value: "instructor", label: "Instructor" },
                    ]}
                  />
                </div>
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
                <Textarea
                  label={
                    role === "instructor"
                      ? "Teaching note (required)"
                      : "Note for the admin (optional)"
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    role === "instructor"
                      ? "e.g. 5 years of industry React/Node experience, taught bootcamps before…"
                      : "Anything the admin should know…"
                  }
                  error={errors.note}
                />
                {role === "instructor" && (
                  <p className="text-[13px] text-muted -mt-2">
                    Instructors must include at least 10 characters about
                    their background.
                  </p>
                )}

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
                    ? "Sending request…"
                    : role === "instructor"
                    ? "Request instructor account"
                    : "Request student account"}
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
