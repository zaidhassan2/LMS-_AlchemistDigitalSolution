"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileText, MessageSquare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { formatPKR } from "@/lib/mock-data";
import { PaymentStatus, Profile } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Drawer, Modal } from "@/components/ui/Overlays";
import { ProgressRing } from "@/components/data/Progress";
import { ReceiptView } from "@/components/domain/CertificateAndReceipt";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

type StudentTableRow = {
  profile: Profile;
  batchId: string;
  batchName: string;
  attendancePct: number;
  feeStatus: PaymentStatus;
  paidPkr: number;
  duePkr: number;
  receiptNo: string;
};

export default function AdminStudentsPage() {
  const { profiles, enrollments, batches, payments, searchQuery } =
    useAppStore();

  const [localSearch, setLocalSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [feeFilter, setFeeFilter] = useState<"all" | PaymentStatus>("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [receiptOpen, setReceiptOpen] = useState(false);

  const studentProfiles = profiles.filter((p) => p.role === "student");

  const rows: StudentTableRow[] = studentProfiles
    .map((profile) => {
      const enr = enrollments.find((e) => e.student_id === profile.id);
      const batch = batches.find((b) => b.id === enr?.batch_id) ?? batches[0];
      const pay = payments.find((p) => p.student_id === profile.id);
      return {
        profile,
        batchId: batch?.id ?? "",
        batchName: batch?.name ?? "Web Dev — Batch 04",
        attendancePct: enr?.attendance_pct ?? 88,
        feeStatus: pay?.status ?? "Paid",
        paidPkr: pay?.paid_pkr ?? 45000,
        duePkr: pay?.due_pkr ?? 0,
        receiptNo: pay?.receipt_no ?? "FGL-R-1182",
      };
    })
    .filter((row) => {
      const q = (localSearch || searchQuery).toLowerCase();
      if (q) {
        const hit =
          row.profile.full_name.toLowerCase().includes(q) ||
          row.profile.email.toLowerCase().includes(q) ||
          row.batchName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (batchFilter !== "all" && row.batchId !== batchFilter) return false;
      if (feeFilter !== "all" && row.feeStatus !== feeFilter) return false;
      return true;
    });

  const selectedRow =
    rows.find((r) => r.profile.id === selectedStudentId) ?? null;
  const selectedPayment = selectedRow
    ? payments.find((p) => p.student_id === selectedRow.profile.id) ??
      payments[0]
    : null;
  const selectedBatch = selectedRow
    ? batches.find((b) => b.id === selectedRow.batchId)
    : undefined;

  const columns: Column<StudentTableRow>[] = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded-pill text-white text-[12px] font-bold inline-flex items-center justify-center shrink-0"
            style={{ backgroundColor: r.profile.avatar_color }}
          >
            {r.profile.avatar_initials}
          </span>
          <div>
            <p className="font-semibold text-ink">{r.profile.full_name}</p>
            <p className="text-[13px] text-muted">{r.profile.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "batch",
      header: "Batch",
      render: (r) => <span className="font-medium text-ink">{r.batchName}</span>,
    },
    {
      key: "attendance",
      header: "Attendance",
      render: (r) => <span className="font-semibold">{r.attendancePct}%</span>,
    },
    {
      key: "fee",
      header: "Fee status",
      render: (r) => (
        <StatusPill
          tone={
            r.feeStatus === "Paid"
              ? "mint"
              : r.feeStatus === "Installment plan"
              ? "butter"
              : "rose"
          }
        >
          {r.feeStatus}
        </StatusPill>
      ),
    },
    {
      key: "due",
      header: "Balance due",
      align: "right",
      render: (r) => (
        <span className="font-semibold text-ink">
          {formatPKR(r.duePkr)}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      role="admin"
      title="Students"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget title="Student directory" countText={`${rows.length} shown`}>
        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
            <Input
              label="Search students"
              hideLabel
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search name, email, or batch..."
            />
            <Select
              label="Filter by batch"
              hideLabel
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              options={[
                { value: "all", label: "All batches" },
                ...batches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              ["all", "Paid", "Installment plan", "Pending dues"] as const
            ).map((status) => (
              <Chip
                key={status}
                active={feeFilter === status}
                onClick={() => setFeeFilter(status)}
              >
                {status === "all" ? "All fees" : status}
              </Chip>
            ))}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.profile.id}
          onRowClick={(r) => setSelectedStudentId(r.profile.id)}
        />
      </Widget>

      {/* Student Detail Drawer */}
      <Drawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedStudentId(null)}
        title={selectedRow?.profile.full_name ?? "Student profile"}
        subtitle={selectedRow?.batchName}
      >
        {selectedRow && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 rounded-widget bg-canvas p-4">
              <div className="space-y-1">
                <p className="text-[14px] text-muted">
                  {selectedRow.profile.email}
                </p>
                <p className="text-[14px] text-muted">
                  {selectedRow.profile.phone} · {selectedRow.profile.city}
                </p>
                <StatusPill
                  tone={
                    selectedRow.feeStatus === "Paid"
                      ? "mint"
                      : selectedRow.feeStatus === "Installment plan"
                      ? "butter"
                      : "rose"
                  }
                >
                  {selectedRow.feeStatus}
                </StatusPill>
              </div>
              <ProgressRing
                value={selectedRow.attendancePct}
                size={84}
                label="Attendance"
              />
            </div>

            {/* Instalment Schedule Table */}
            <div>
              <h3 className="font-heading text-[16px] font-semibold text-ink mb-2.5">
                Instalment schedule
              </h3>
              <div className="rounded-row border border-line divide-y divide-line">
                <div className="flex items-center justify-between px-4 py-3 text-[14px]">
                  <span className="font-medium text-ink">
                    Receipt {selectedRow.receiptNo}
                  </span>
                  <span className="font-semibold text-mint">
                    {formatPKR(selectedRow.paidPkr)} paid
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-[14px]">
                  <span className="font-medium text-ink">
                    Remaining balance
                  </span>
                  <span className="font-semibold text-ink">
                    {formatPKR(selectedRow.duePkr)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Button
                variant="electric"
                fullWidth
                onClick={() => setReceiptOpen(true)}
              >
                <FileText size={16} strokeWidth={1.75} />
                Download receipt
              </Button>
              <Link href="/admin/messages" className="w-full">
                <Button variant="outline" fullWidth>
                  <MessageSquare size={16} strokeWidth={1.75} />
                  Message student
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Drawer>

      {/* Printable Receipt Modal */}
      <Modal
        open={receiptOpen && Boolean(selectedPayment) && Boolean(selectedRow)}
        onClose={() => setReceiptOpen(false)}
        title="Fee receipt"
        subtitle={selectedPayment?.receipt_no}
      >
        {selectedPayment && selectedRow && (
          <ReceiptView
            payment={selectedPayment}
            student={selectedRow.profile}
            batch={selectedBatch}
          />
        )}
      </Modal>
    </AppShell>
  );
}
