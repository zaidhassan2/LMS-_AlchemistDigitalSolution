"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { registerInstructorSchema } from "@/lib/validation/schemas";
import * as studentsApi from "@/lib/api/students";
import { apiFetch } from "@/lib/api/client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { Can } from "@/components/ui/Can";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { Profile } from "@/lib/types";

const REAL_MODE = isSupabaseConfigured();

export default function AdminInstructorsPage() {
  const { profiles, scope, refresh, pushToast } = useAppStore();

  const [instructors, setInstructors] = useState<Profile[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    if (REAL_MODE) {
      try {
        const res = await apiFetch<{ data: Profile[] }>("/profiles");
        setInstructors(res.data.filter((p) => p.role === "instructor"));
        return;
      } catch {
        setInstructors([]);
        return;
      }
    }
    setInstructors(profiles.filter((p) => p.role === "instructor"));
  }, [profiles]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [reg, setReg] = useState({ full_name: "", email: "", phone: "" });
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const columns: Column<Profile>[] = [
    {
      key: "name",
      header: "Instructor",
      render: (p) => (
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded-pill inline-flex items-center justify-center text-[12px] font-bold text-white shrink-0"
            style={{ background: p.avatar_color }}
          >
            {p.avatar_initials}
          </span>
          <div>
            <p className="font-semibold text-ink">{p.full_name}</p>
            <p className="text-[13px] text-muted">{p.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (p) => <span className="text-muted">{p.phone}</span>,
    },
    {
      key: "city",
      header: "City",
      render: (p) => <span className="text-muted">{p.city}</span>,
    },
    {
      key: "joined",
      header: "Joined",
      render: (p) => <span className="text-muted">{p.joined_at}</span>,
    },
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = registerInstructorSchema.safeParse(reg);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setRegErrors(errs);
      return;
    }
    setRegErrors({});
    setSubmitting(true);
    try {
      const result = await studentsApi.registerInstructor(scope, parsed.data);
      setTempPassword(result.temporary_password);
      pushToast("Instructor account created.", "mint");
      setReloadKey((k) => k + 1);
      if (!REAL_MODE) await refresh();
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : "Could not create instructor.",
        "rose"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setRegisterOpen(false);
    setTempPassword(null);
    setReg({ full_name: "", email: "", phone: "" });
    setRegErrors({});
  };

  return (
    <AppShell
      role="admin"
      title="Instructors"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Teaching staff"
        countText={`${instructors.length} instructors`}
        rightSlot={
          <Can permission="course:assign-instructor">
            <Button
              variant="volt"
              size="sm"
              onClick={() => setRegisterOpen(true)}
            >
              <UserPlus size={16} strokeWidth={2} />
              Register instructor
            </Button>
          </Can>
        }
      >
        <DataTable
          columns={columns}
          rows={instructors}
          rowKey={(p) => p.id}
          emptyText="No instructors yet."
        />
      </Widget>

      <Modal
        open={registerOpen}
        onClose={closeModal}
        title="Register instructor"
        subtitle="Creates a portal account with instructor access"
        maxWidth="max-w-md"
      >
        {tempPassword ? (
          <div className="space-y-4">
            <p className="text-[15px] text-ink">
              Account created for <strong>{reg.full_name}</strong>. Share
              these temporary credentials — they are shown only once.
            </p>
            <div className="rounded-card border border-line bg-canvas p-4 space-y-2">
              <div className="flex justify-between text-[14px]">
                <span className="text-muted">Email</span>
                <span className="font-semibold text-ink">{reg.email}</span>
              </div>
              <div className="flex justify-between text-[14px]">
                <span className="text-muted">Temporary password</span>
                <span className="font-mono font-semibold text-ink">
                  {tempPassword}
                </span>
              </div>
            </div>
            <Button variant="volt" fullWidth onClick={closeModal}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <Input
              label="Full name"
              value={reg.full_name}
              onChange={(e) => setReg({ ...reg, full_name: e.target.value })}
              placeholder="e.g. Hamza Rauf"
              error={regErrors.full_name}
            />
            <Input
              label="Email"
              type="email"
              value={reg.email}
              onChange={(e) => setReg({ ...reg, email: e.target.value })}
              placeholder="name@forgeline.edu.pk"
              error={regErrors.email}
            />
            <Input
              label="Phone"
              type="tel"
              value={reg.phone}
              onChange={(e) => setReg({ ...reg, phone: e.target.value })}
              placeholder="0300 4189201"
              error={regErrors.phone}
            />
            <Button
              type="submit"
              variant="volt"
              fullWidth
              disabled={submitting}
            >
              {submitting ? "Creating…" : "Create instructor account"}
            </Button>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
