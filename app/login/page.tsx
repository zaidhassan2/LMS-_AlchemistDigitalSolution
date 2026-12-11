"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Role } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { SegmentedControl } from "@/components/ui/Tabs";
import { Input } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { ClayThumbsUp, IsoLaptop } from "@/components/illustrations";

const DEMO_CREDENTIALS: Record<Role, { email: string; password: string }> = {
  student: {
    email: "hamza.rauf@forgeline.edu.pk",
    password: "batch04-student",
  },
  instructor: {
    email: "ayesha.tariq@forgeline.edu.pk",
    password: "mentor-forgeline",
  },
  admin: {
    email: "bilal.ahmed@forgeline.edu.pk",
    password: "admin-lahore",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const { setActiveRole } = useAppStore();

  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState(DEMO_CREDENTIALS.student.email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS.student.password);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleRoleSwitch = (nextRole: Role) => {
    setRole(nextRole);
    setEmail(DEMO_CREDENTIALS[nextRole].email);
    setPassword(DEMO_CREDENTIALS[nextRole].password);
    setEmailError("");
    setPasswordError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let valid = true;
    if (!email.trim() || !email.includes("@")) {
      setEmailError("Enter a valid Forgeline email address.");
      valid = false;
    } else {
      setEmailError("");
    }
    if (!password.trim() || password.trim().length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      valid = false;
    } else {
      setPasswordError("");
    }
    if (!valid) return;

    setActiveRole(role);
    router.push(`/${role}`);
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
              <span className="w-8 h-8 rounded-[10px] bg-volt inline-flex items-center justify-center">
                <span className="w-3 h-3 rounded-[3px] bg-ink inline-block" />
              </span>
              <span className="font-display text-[20px] font-bold text-white">
                Forgeline
              </span>
            </div>

            <h1 className="font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold leading-tight text-white">
              One portal for lessons, fees and batch updates.
            </h1>
          </div>

          <div className="flex items-end justify-between pt-8 pointer-events-none">
            <IsoLaptop className="w-40 h-40 sm:w-44 sm:h-44" />
            <ClayThumbsUp className="w-28 h-28 sm:w-32 sm:h-32 -mb-4" />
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
                Switch role below to pre-fill demo credentials.
              </p>
            </div>

            <SegmentedControl
              value={role}
              onChange={handleRoleSwitch}
              options={[
                { value: "student", label: "Student" },
                { value: "instructor", label: "Instructor" },
                { value: "admin", label: "Admin" },
              ]}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
              />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={passwordError}
              />

              <Button type="submit" variant="volt" fullWidth size="lg">
                Sign in as{" "}
                <span className="capitalize">{role}</span>
              </Button>
            </form>
          </div>

          <div className="pt-6 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <Link
              href="/verify/FGL-2026-0418"
              className="font-semibold text-electric hover:underline"
            >
              Verify a certificate
            </Link>
            <span className="text-muted">Johar Town Campus · Lahore</span>
          </div>
        </div>
      </div>
    </div>
  );
}
