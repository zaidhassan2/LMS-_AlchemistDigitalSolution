"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { DEMO_CREDENTIALS } from "@/lib/auth/demo";
import { ROLE_HOME } from "@/lib/auth/permissions";
import { login as apiLogin } from "@/lib/api/auth";
import {
  changePasswordSchema,
  profileUpdateSchema,
} from "@/lib/validation/schemas";
import { Role } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { StatusPill } from "@/components/ui/Badges";

export function SettingsView({ role }: { role: Role }) {
  const router = useRouter();
  const { currentProfile, updateProfile, scope, pushToast } = useAppStore();

  const [profile, setProfile] = useState({
    full_name: currentProfile.full_name,
    phone: currentProfile.phone,
    city: currentProfile.city,
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>(
    {}
  );
  const [profileSaving, setProfileSaving] = useState(false);

  const [campusPref, setCampusPref] = useState("Johar Town, Lahore");
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [liveClassAlerts, setLiveClassAlerts] = useState(true);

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

  const handlePreferencesSave = (e: React.FormEvent) => {
    e.preventDefault();
    pushToast("Workspace and campus preferences saved.", "mint");
  };

  const handleSwitchWorkspace = async (targetRole: Role) => {
    const creds = DEMO_CREDENTIALS[targetRole];
    const result = await apiLogin({
      role: targetRole,
      email: creds.email,
      password: creds.password,
    });
    if (result.ok) {
      router.push(ROLE_HOME[targetRole]);
    } else {
      pushToast("Could not switch workspace. Try again.", "rose");
    }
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
    setTimeout(() => {
      setPwSaving(false);
      setPw({ current_password: "", new_password: "", confirm_password: "" });
      pushToast("Password updated (demo — not stored).", "mint");
    }, 600);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Profile */}
      <Widget title="Profile & Contact" className="lg:col-span-6">
        <div className="flex items-center gap-4 pb-5 border-b border-line">
          <span
            className="w-16 h-16 rounded-pill text-white font-display text-[20px] font-bold inline-flex items-center justify-center shrink-0"
            style={{ backgroundColor: currentProfile.avatar_color }}
            aria-hidden="true"
          >
            {currentProfile.avatar_initials}
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-[20px] font-semibold text-ink truncate">
              {currentProfile.full_name}
            </h2>
            <p className="text-[14px] text-muted truncate">
              {currentProfile.email}
            </p>
            <div className="pt-1.5">
              <StatusPill tone="electric">{role}</StatusPill>
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="pt-5 space-y-4">
          <Input label="Account email" value={currentProfile.email} readOnly />
          <Input
            label="Full name"
            value={profile.full_name}
            onChange={(e) =>
              setProfile({ ...profile, full_name: e.target.value })
            }
            error={profileErrors.full_name}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              onChange={(e) =>
                setProfile({ ...profile, city: e.target.value })
              }
            />
          </div>
          <div className="flex items-center gap-2 text-[14px] text-muted">
            <User size={15} strokeWidth={1.75} />
            <span>Avatar initials update automatically from your name.</span>
          </div>
          <Button type="submit" variant="electric" disabled={profileSaving}>
            {profileSaving ? "Saving…" : "Save profile"}
          </Button>
        </form>
      </Widget>

      {/* Right column: Campus & Workspace + Security */}
      <div className="lg:col-span-6 space-y-5">
        <Widget title="Workspace & Campus Preferences">
          <form onSubmit={handlePreferencesSave} className="space-y-4">
            <Select
              label="Primary campus"
              value={campusPref}
              onChange={(e) => setCampusPref(e.target.value)}
              options={[
                { value: "Johar Town, Lahore", label: "Johar Town, Lahore" },
                { value: "Online Live Stream", label: "Online Live Stream" },
              ]}
            />

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-3 text-[15px] text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={liveClassAlerts}
                  onChange={(e) => setLiveClassAlerts(e.target.checked)}
                  className="w-4 h-4 accent-[#2F5BFF]"
                />
                <span>Notify 30 minutes before live batch classes</span>
              </label>
              <label className="flex items-center gap-3 text-[15px] text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="w-4 h-4 accent-[#2F5BFF]"
                />
                <span>Email fee receipts &amp; assignment grade summaries</span>
              </label>
            </div>

            <Button type="submit" variant="electric">
              Save preferences
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-line">
            <p className="text-[14px] font-semibold text-muted mb-2.5">
              Switch demo workspace
            </p>
            <div className="flex flex-wrap gap-2">
              {(["student", "instructor", "admin"] as Role[]).map((r) => (
                <Button
                  key={r}
                  variant={r === scope.role ? "electric" : "outline"}
                  size="sm"
                  onClick={() => void handleSwitchWorkspace(r)}
                >
                  <span className="capitalize">{r}</span>
                </Button>
              ))}
            </div>
          </div>
        </Widget>

        <Widget title="Change password">
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            </div>
            <p className="text-[14px] text-muted">
              Demo mode: validates password rules locally without storing
              credentials.
            </p>
            <Button type="submit" variant="volt" disabled={pwSaving}>
              {pwSaving ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Widget>
      </div>
    </div>
  );
}
