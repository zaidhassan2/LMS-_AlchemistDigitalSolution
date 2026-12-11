"use client";

import React, { useState } from "react";
import { User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import {
  changePasswordSchema,
  profileUpdateSchema,
} from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";

export default function StudentSettingsPage() {
  const { currentProfile, updateProfile, pushToast } = useAppStore();

  const [profile, setProfile] = useState({
    full_name: currentProfile.full_name,
    phone: currentProfile.phone,
    city: currentProfile.city,
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSaving, setProfileSaving] = useState(false);

  const [pw, setPw] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSaving, setPwSaving] = useState(false);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (profileSaving) return;
    const parsed = profileUpdateSchema.safeParse(profile);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setProfileErrors(errs);
      return;
    }
    setProfileErrors({});
    setProfileSaving(true);
    updateProfile(parsed.data);
    setTimeout(() => setProfileSaving(false), 500);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwSaving) return;
    const parsed = changePasswordSchema.safeParse(pw);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setPwErrors(errs);
      return;
    }
    setPwErrors({});
    setPwSaving(true);
    // Mock auth: validation only until the backend lands.
    setTimeout(() => {
      setPwSaving(false);
      setPw({ current_password: "", new_password: "", confirm_password: "" });
      pushToast("Password updated (demo — not stored).", "mint");
    }, 600);
  };

  return (
    <AppShell role="student" title="Profile & Settings">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Profile card */}
        <Widget title="Profile" className="lg:col-span-5">
          <div className="flex items-center gap-4 pb-5 border-b border-line">
            <span
              className="w-16 h-16 rounded-pill text-white text-[20px] font-bold inline-flex items-center justify-center"
              style={{ backgroundColor: currentProfile.avatar_color }}
              aria-hidden="true"
            >
              {currentProfile.avatar_initials}
            </span>
            <div>
              <h2 className="font-heading text-[20px] font-semibold text-ink">
                {currentProfile.full_name}
              </h2>
              <p className="text-[14px] text-muted">
                {currentProfile.email}
              </p>
              <div className="pt-1.5">
                <StatusPill tone="electric">
                  {currentProfile.role}
                </StatusPill>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="pt-5 space-y-4">
            <Input
              label="Full name"
              value={profile.full_name}
              onChange={(e) =>
                setProfile({ ...profile, full_name: e.target.value })
              }
              error={profileErrors.full_name}
            />
            <Input
              label="Phone"
              type="tel"
              value={profile.phone}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
              placeholder="0300 4189201"
              error={profileErrors.phone}
            />
            <Input
              label="City"
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
            />
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <User size={14} strokeWidth={1.75} />
              <span>Avatar initials update automatically from your name.</span>
            </div>
            <Button type="submit" variant="electric" disabled={profileSaving}>
              {profileSaving ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </Widget>

        {/* Password card */}
        <Widget title="Change password" className="lg:col-span-7">
          <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={pw.current_password}
              onChange={(e) =>
                setPw({ ...pw, current_password: e.target.value })
              }
              error={pwErrors.current_password}
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={pw.new_password}
              onChange={(e) =>
                setPw({ ...pw, new_password: e.target.value })
              }
              error={pwErrors.new_password}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={pw.confirm_password}
              onChange={(e) =>
                setPw({ ...pw, confirm_password: e.target.value })
              }
              error={pwErrors.confirm_password}
            />
            <p className="text-[13px] text-muted">
              Demo mode: the form validates input but does not store a real
              password yet.
            </p>
            <Button type="submit" variant="volt" disabled={pwSaving}>
              {pwSaving ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Widget>
      </div>
    </AppShell>
  );
}
