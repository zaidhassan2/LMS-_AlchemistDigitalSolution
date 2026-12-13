"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Trash2, UserX } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import * as regApi from "@/lib/api/registrations";
import { RegistrationRequest } from "@/lib/api/registrations";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusPill } from "@/components/ui/Badges";
import { SegmentedControl } from "@/components/ui/Tabs";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

type Tab = "pending" | "rejected";

export default function AdminRequestsPage() {
  const { scope, pushToast, refresh } = useAppStore();

  const [tab, setTab] = useState<Tab>("pending");
  const [rows, setRows] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<RegistrationRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<RegistrationRequest | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await regApi.listRegistrations(scope, tab));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load registration requests."
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [scope, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const afterAction = async (emailSent: boolean, verb: string) => {
    if (!emailSent) {
      pushToast(`${verb}, but the email could not be sent.`, "rose");
    } else {
      pushToast(`${verb}.`, "mint");
    }
    await load();
    await refresh();
  };

  const handleApprove = async (r: RegistrationRequest) => {
    setActionId(r.id);
    try {
      const res = await regApi.approveRegistration(scope, r.id);
      await afterAction(res.email_sent, `Approved ${r.full_name}`);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Approval failed.",
        "rose"
      );
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setActionId(rejectTarget.id);
    try {
      const res = await regApi.rejectRegistration(
        scope,
        rejectTarget.id,
        rejectReason.trim() || undefined
      );
      setRejectTarget(null);
      setRejectReason("");
      await afterAction(res.email_sent, `Rejected ${rejectTarget.full_name}`);
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Rejection failed.",
        "rose"
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionId(deleteTarget.id);
    try {
      await regApi.deleteRegistration(scope, deleteTarget.id);
      setDeleteTarget(null);
      pushToast("Request deleted — the email can register again.", "mint");
      await load();
      await refresh();
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Delete failed.",
        "rose"
      );
    } finally {
      setActionId(null);
    }
  };

  const columns: Column<RegistrationRequest>[] = [
    {
      key: "name",
      header: "Applicant",
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-ink truncate">{r.full_name}</p>
          <p className="text-[13px] text-muted truncate">
            {r.email} · {r.phone}
          </p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (r) => (
        <StatusPill tone={r.role === "instructor" ? "electric" : "mint"}>
          {r.role === "instructor" ? "Instructor" : "Student"}
        </StatusPill>
      ),
    },
    {
      key: "note",
      header: "Note",
      render: (r) => (
        <p className="text-[13px] text-muted max-w-[280px] truncate">
          {r.signup_note || "—"}
        </p>
      ),
    },
    {
      key: "date",
      header: "Requested",
      render: (r) => (
        <span className="text-[13px] text-muted whitespace-nowrap">
          {formatDateTime(r.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (r) =>
        tab === "pending" ? (
          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="volt"
              disabled={actionId === r.id}
              onClick={() => void handleApprove(r)}
            >
              <Check size={14} strokeWidth={2} />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={actionId === r.id}
              onClick={() => {
                setRejectTarget(r);
                setRejectReason("");
              }}
            >
              <UserX size={14} strokeWidth={2} />
              Reject
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            {r.rejection_reason && (
              <span className="text-[12px] text-muted max-w-[160px] truncate">
                {r.rejection_reason}
              </span>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={actionId === r.id}
              onClick={() => setDeleteTarget(r)}
            >
              <Trash2 size={14} strokeWidth={2} />
              Delete
            </Button>
          </div>
        ),
    },
  ];

  return (
    <AppShell
      role="admin"
      title="Registration requests"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Account requests"
        countText={
          loading
            ? "Loading…"
            : `${rows.length} ${tab === "pending" ? "pending" : "rejected"}`
        }
        rightSlot={
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: "pending", label: "Pending" },
              { value: "rejected", label: "Rejected" },
            ]}
          />
        }
      >
        {error ? (
          <div className="rounded-row bg-rose-bg px-4 py-6 text-center space-y-3">
            <p className="text-[15px] font-medium text-rose">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 rounded-row bg-canvas animate-pulse"
              />
            ))}
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            emptyText={
              tab === "pending"
                ? "No pending requests — new signups will appear here."
                : "No rejected requests."
            }
          />
        )}
      </Widget>

      <Modal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title="Reject request"
        subtitle={rejectTarget?.full_name}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[14px] text-muted">
            The applicant stays banned and gets a rejection email. You can
            delete the request afterwards so the email can register again.
          </p>
          <Textarea
            label="Reason (optional — included in the email)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Not enough teaching experience yet…"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setRejectTarget(null)}
              disabled={actionId !== null}
            >
              Cancel
            </Button>
            <Button
              variant="electric"
              onClick={() => void handleReject()}
              disabled={actionId !== null}
            >
              {actionId ? "Rejecting…" : "Reject request"}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete rejected request"
        itemName={deleteTarget?.email ?? "this account"}
      />
    </AppShell>
  );
}
