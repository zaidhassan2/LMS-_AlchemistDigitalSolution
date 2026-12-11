"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { formatPKR } from "@/lib/mock-data";
import { Payment } from "@/lib/types";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";
import { recordPaymentSchema } from "@/lib/validation/schemas";
import { Can } from "@/components/ui/Can";

export default function AdminFeesPage() {
  const {
    payments,
    profiles,
    pendingDuesTotal,
    recordPayment,
    searchQuery,
  } = useAppStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState(
    payments.find((p) => p.due_pkr > 0)?.id ?? payments[0]?.id ?? ""
  );
  const [amount, setAmount] = useState("15000");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const visiblePayments = payments.filter((p) => {
    if (!searchQuery) return true;
    const stu = profiles.find((pr) => pr.id === p.student_id);
    return (
      stu?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.receipt_no.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalPaidShown = visiblePayments.reduce((s, p) => s + p.paid_pkr, 0);

  const openModalFor = (paymentId?: string) => {
    if (paymentId) setSelectedPaymentId(paymentId);
    setError("");
    setModalOpen(true);
  };

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = recordPaymentSchema.safeParse({
      payment_id: selectedPaymentId,
      amount_pkr: amount,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid amount.");
      return;
    }
    setError("");
    setSubmitting(true);
    recordPayment(parsed.data.payment_id, parsed.data.amount_pkr);
    setTimeout(() => {
      setSubmitting(false);
      setModalOpen(false);
    }, 500);
  };

  const columns: Column<Payment>[] = [
    {
      key: "student",
      header: "Student",
      render: (p) => {
        const stu = profiles.find((pr) => pr.id === p.student_id);
        return (
          <div>
            <p className="font-semibold text-ink">{stu?.full_name}</p>
            <p className="text-[12px] text-muted">{p.receipt_no}</p>
          </div>
        );
      },
    },
    {
      key: "plan",
      header: "Plan",
      render: (p) => p.instalment_label,
    },
    {
      key: "paid",
      header: "Paid",
      render: (p) => (
        <span className="font-semibold text-mint">
          {formatPKR(p.paid_pkr)}
        </span>
      ),
    },
    {
      key: "due",
      header: "Due",
      render: (p) => (
        <span className="font-semibold text-ink">{formatPKR(p.due_pkr)}</span>
      ),
    },
    {
      key: "next_due",
      header: "Next due date",
      render: (p) => <span className="text-muted">{p.due_date}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (p) => (
        <div className="flex items-center justify-end gap-2">
          <StatusPill
            tone={
              p.status === "Paid"
                ? "mint"
                : p.status === "Installment plan"
                ? "butter"
                : "rose"
            }
          >
            {p.status}
          </StatusPill>
          {p.due_pkr > 0 && (
            <Can permission="fee:record">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openModalFor(p.id)}
              >
                Pay
              </Button>
            </Can>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      role="admin"
      title="Fees & Instalments"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <Widget
        title="Instalment ledger"
        countText={`${visiblePayments.length} accounts`}
        rightSlot={
          <Can permission="fee:record">
            <Button variant="volt" size="sm" onClick={() => openModalFor()}>
              <Plus size={16} strokeWidth={2} />
              Record payment
            </Button>
          </Can>
        }
      >
        <DataTable
          columns={columns}
          rows={visiblePayments}
          rowKey={(p) => p.id}
        />

        {/* Totals Row */}
        <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4 rounded-row bg-canvas px-4 py-3.5">
          <div className="text-[14px] text-muted">
            Ledger collected:{" "}
            <strong className="text-mint">{formatPKR(totalPaidShown)}</strong>
          </div>
          <div className="text-[15px] font-semibold text-ink">
            Pending dues total:{" "}
            <span className="font-display text-electric">
              {formatPKR(pendingDuesTotal)}
            </span>
          </div>
        </div>
      </Widget>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record fee payment"
        subtitle="Updates student instalment status and total dues"
      >
        <form onSubmit={handleRecord} className="space-y-4">
          <Select
            label="Student account"
            value={selectedPaymentId}
            onChange={(e) => setSelectedPaymentId(e.target.value)}
            options={payments.map((p) => {
              const stu = profiles.find((pr) => pr.id === p.student_id);
              return {
                value: p.id,
                label: `${stu?.full_name} — Due ${formatPKR(p.due_pkr)}`,
              };
            })}
          />
          <Input
            label="Amount received (PKR)"
            type="number"
            min={500}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={error}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="electric"
              disabled={submitting}
            >
              {submitting ? "Recording…" : "Confirm payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
