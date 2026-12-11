"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileText, MessageSquare, Plus, UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { formatPKR } from "@/lib/mock-data";
import { maskPhone } from "@/lib/utils";
import { PaymentStatus, Profile } from "@/lib/types";
import {
  registerStudentSchema,
  RegisterStudentInput,
} from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Drawer, Modal } from "@/components/ui/Overlays";
import { ProgressRing } from "@/components/data/Progress";
import { ReceiptView } from "@/components/domain/CertificateAndReceipt";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { Can } from "@/components/ui/Can";

type StudentTableRow = {
  profile: Profile;
  batchId: string;
  batchName: string;
  courseName: string;
  attendancePct: number;
  feeStatus: PaymentStatus;
  paidPkr: number;
  duePkr: number;
  receiptNo: string;
};

const FEE_PLAN_OPTIONS = [
  { value: "full", label: "Full Paid" },
  { value: "installment", label: "Installment Plan" },
  { value: "pending", label: "Pending Dues" },
];

export default function AdminStudentsPage() {
  const {
    profiles,
    enrollments,
    batches,
    courses,
    payments,
    searchQuery,
    registerStudent,
  } = useAppStore();

  const [localSearch, setLocalSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [feeFilter, setFeeFilter] = useState<"all" | PaymentStatus>("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Register form state
  const [reg, setReg] = useState({
    full_name: "",
    email: "",
    phone: "",
    course_id: courses[0]?.id ?? "",
    batch_id: batches[0]?.id ?? "",
    fee_plan: "installment" as RegisterStudentInput["fee_plan"],
    instalments_count: "3",
    first_payment_pkr: "20000",
  });
  const [regErrors, setRegErrors] = useState<
    Partial<Record<keyof RegisterStudentInput, string>>
  >({});

  const studentProfiles = profiles.filter((p) => p.role === "student");

  const rows: StudentTableRow[] = studentProfiles
    .map((profile) => {
      const enr = enrollments.find((e) => e.student_id === profile.id);
      const batch = batches.find((b) => b.id === enr?.batch_id) ?? batches[0];
      const course = courses.find((c) => c.id === enr?.course_id);
      const pay = payments.find((p) => p.student_id === profile.id);
      return {
        profile,
        batchId: batch?.id ?? "",
        batchName: batch?.name ?? "—",
        courseName: course?.title ?? "—",
        attendancePct: enr?.attendance_pct ?? 0,
        feeStatus: pay?.status ?? "Pending dues",
        paidPkr: pay?.paid_pkr ?? 0,
        duePkr: pay?.due_pkr ?? 0,
        receiptNo: pay?.receipt_no ?? "—",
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
  const selectedPayments = selectedRow
    ? payments.filter((p) => p.student_id === selectedRow.profile.id)
    : [];
  const selectedPayment = selectedPayments[0] ?? null;
  const selectedBatch = selectedRow
    ? batches.find((b) => b.id === selectedRow.batchId)
    : undefined;

  const batchesForCourse = batches.filter(
    (b) => b.course_id === reg.course_id
  );

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = registerStudentSchema.safeParse({
      ...reg,
      instalments_count: reg.instalments_count,
      first_payment_pkr: reg.first_payment_pkr,
    });
    if (!parsed.success) {
      const errs: typeof regErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof RegisterStudentInput;
        if (!errs[key]) errs[key] = issue.message;
      }
      setRegErrors(errs);
      return;
    }
    setRegErrors({});
    setSubmitting(true);
    registerStudent(parsed.data);
    // Service runs async inside the store; close after a beat and reset.
    setTimeout(() => {
      setSubmitting(false);
      setRegisterOpen(false);
      setReg({
        full_name: "",
        email: "",
        phone: "",
        course_id: courses[0]?.id ?? "",
        batch_id: batches[0]?.id ?? "",
        fee_plan: "installment",
        instalments_count: "3",
        first_payment_pkr: "20000",
      });
    }, 500);
  };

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
            <p className="text-[13px] text-muted">{maskPhone(r.profile.phone)}</p>
          </div>
        </div>
      ),
    },
    {
      key: "batch",
      header: "Batch",
      render: (r) => (
        <div>
          <span className="font-medium text-ink">{r.batchName}</span>
          <p className="text-[12px] text-muted">{r.courseName}</p>
        </div>
      ),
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
      <Widget
        title="Student directory"
        countText={`${rows.length} shown`}
        rightSlot={
          <Can permission="student:register">
            <Button
              variant="volt"
              size="sm"
              onClick={() => setRegisterOpen(true)}
            >
              <UserPlus size={16} strokeWidth={2} />
              Register student
            </Button>
          </Can>
        }
      >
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
          emptyText="No students match these filters. Register a new student to get started."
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

            {/* Instalment Schedule */}
            <div>
              <h3 className="font-heading text-[16px] font-semibold text-ink mb-2.5">
                Instalment schedule
              </h3>
              {selectedPayments.length === 0 ? (
                <p className="rounded-row bg-canvas px-4 py-4 text-[14px] text-muted">
                  No fee plan on record for this student yet.
                </p>
              ) : (
                <div className="rounded-row border border-line divide-y divide-line">
                  {selectedPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="px-4 py-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[14px]">
                        <span className="font-medium text-ink">
                          {pay.instalment_label} · {pay.receipt_no}
                        </span>
                        <StatusPill
                          tone={
                            pay.status === "Paid"
                              ? "mint"
                              : pay.status === "Installment plan"
                              ? "butter"
                              : "rose"
                          }
                        >
                          {pay.status}
                        </StatusPill>
                      </div>
                      <div className="flex items-center justify-between text-[13px] text-muted">
                        <span>
                          Paid {formatPKR(pay.paid_pkr)} of{" "}
                          {formatPKR(pay.amount_pkr)}
                        </span>
                        <span>
                          Balance {formatPKR(pay.due_pkr)} · Next due{" "}
                          {pay.due_date}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Can permission="receipt:download">
                <Button
                  variant="electric"
                  fullWidth
                  onClick={() => setReceiptOpen(true)}
                  disabled={!selectedPayment}
                >
                  <FileText size={16} strokeWidth={1.75} />
                  Download receipt
                </Button>
              </Can>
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

      {/* Register Student Modal */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register student"
        subtitle="Creates the profile, enrols them in a batch and sets up the fee plan"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full name"
              value={reg.full_name}
              onChange={(e) => setReg({ ...reg, full_name: e.target.value })}
              placeholder="e.g. Hamza Rauf"
              error={regErrors.full_name}
            />
            <Input
              label="Phone"
              type="tel"
              value={reg.phone}
              onChange={(e) => setReg({ ...reg, phone: e.target.value })}
              placeholder="0300 4189201"
              error={regErrors.phone}
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={reg.email}
            onChange={(e) => setReg({ ...reg, email: e.target.value })}
            placeholder="name@forgeline.edu.pk"
            error={regErrors.email}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Course"
              value={reg.course_id}
              onChange={(e) => {
                const courseId = e.target.value;
                const firstBatch = batches.find((b) => b.course_id === courseId);
                setReg({
                  ...reg,
                  course_id: courseId,
                  batch_id: firstBatch?.id ?? "",
                });
              }}
              options={courses.map((c) => ({
                value: c.id,
                label: `${c.title} (${formatPKR(c.fee_pkr)})`,
              }))}
              error={regErrors.course_id}
            />
            <Select
              label="Batch"
              value={reg.batch_id}
              onChange={(e) => setReg({ ...reg, batch_id: e.target.value })}
              options={batchesForCourse.map((b) => ({
                value: b.id,
                label: `${b.name} · ${b.student_count}/${b.capacity} seats`,
              }))}
              error={regErrors.batch_id}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Fee plan"
              value={reg.fee_plan}
              onChange={(e) =>
                setReg({
                  ...reg,
                  fee_plan: e.target.value as RegisterStudentInput["fee_plan"],
                })
              }
              options={FEE_PLAN_OPTIONS}
            />
            {reg.fee_plan !== "full" && (
              <Input
                label="No. of instalments"
                type="number"
                min={1}
                max={12}
                value={reg.instalments_count}
                onChange={(e) =>
                  setReg({ ...reg, instalments_count: e.target.value })
                }
                error={regErrors.instalments_count}
              />
            )}
            <Input
              label="First payment (PKR)"
              type="number"
              min={0}
              value={reg.first_payment_pkr}
              onChange={(e) =>
                setReg({ ...reg, first_payment_pkr: e.target.value })
              }
              error={regErrors.first_payment_pkr}
            />
          </div>
          <p className="text-[13px] text-muted">
            A receipt is generated automatically and the student appears in the
            batch attendance grid.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setRegisterOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={submitting}>
              {submitting ? "Registering…" : (
                <>
                  <Plus size={16} strokeWidth={2} />
                  Register &amp; enrol
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
