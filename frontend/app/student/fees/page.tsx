"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { AppShell } from "@/components/layout/AppShell";
import { Payment, PaymentRequest } from "@/lib/types";
import { Widget, StatRow, StatWidget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Overlays";
import { ReceiptView } from "@/components/domain/CertificateAndReceipt";
import { NotEnrolledNotice } from "@/components/domain/NotEnrolledNotice";
import * as feesApi from "@/lib/api/fees";
import * as enrollApi from "@/lib/api/enrollments";
import { formatPKR } from "@/lib/utils";

export default function StudentFeesPage() {
  const {
    payments,
    batches,
    enrollments,
    currentProfile,
    scope,
    searchQuery,
  } = useAppStore();

  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    enrollApi
      .getPaymentInstructions(scope)
      .then(setInstructions)
      .catch(() => setInstructions(""));
  }, [scope]);

  const loadRequests = useCallback(() => {
    feesApi
      .listPaymentRequests(scope)
      .then(setRequests)
      .catch(() => setRequests([]));
  }, [scope]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const visiblePayments = payments.filter((p) => {
    if (!searchQuery) return true;
    return (
      p.receipt_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.instalment_label.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalDue = payments.reduce((s, p) => s + p.due_pkr, 0);
  const totalPaid = payments.reduce((s, p) => s + p.paid_pkr, 0);
  const nextDue = payments
    .filter((p) => p.due_pkr > 0 && p.due_date)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))[0];

  const payableAccounts = payments.filter((p) => p.due_pkr > 0);

  const openRequestModal = (paymentId?: string) => {
    setSelectedPaymentId(
      paymentId ?? payableAccounts[0]?.id ?? payments[0]?.id ?? ""
    );
    const account = payments.find(
      (p) => p.id === (paymentId ?? payableAccounts[0]?.id ?? payments[0]?.id)
    );
    setAmount(account && account.due_pkr > 0 ? String(account.due_pkr) : "");
    setReference("");
    setNote("");
    setError("");
    setRequestOpen(true);
  };

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const amt = Number(amount);
    if (!selectedPaymentId || !Number.isInteger(amt) || amt <= 0) {
      setError("Enter a valid amount in PKR.");
      return;
    }
    const account = payments.find((p) => p.id === selectedPaymentId);
    if (account && amt > account.due_pkr) {
      setError(`Amount cannot exceed the outstanding due of ${formatPKR(account.due_pkr)}.`);
      return;
    }
    const ref = reference.trim();
    if (ref.length < 3 || ref.length > 80) {
      setError("Enter the transaction/reference id (3–80 characters).");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await feesApi.createPaymentRequest(scope, {
        payment_id: selectedPaymentId,
        amount_pkr: amt,
        note: note.trim() || undefined,
        reference: ref,
      });
      setRequestOpen(false);
      loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestStatusTone = (s: PaymentRequest["status"]) =>
    s === "approved" ? "mint" : s === "declined" ? "rose" : "butter";

  const columns: Column<Payment>[] = [
    {
      key: "receipt",
      header: "Receipt",
      render: (p) => (
        <div>
          <p className="font-semibold text-ink">{p.receipt_no}</p>
          <p className="text-[12px] text-muted">{p.instalment_label}</p>
        </div>
      ),
    },
    {
      key: "paid",
      header: "Paid",
      render: (p) => (
        <span className="font-semibold text-mint">{formatPKR(p.paid_pkr)}</span>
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
      key: "due_date",
      header: "Next due",
      render: (p) => (
        <span className="text-muted whitespace-nowrap">{p.due_date || "—"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (p) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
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
          <Button
            variant="outline"
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setReceiptPayment(p)}
          >
            Receipt
          </Button>
          {p.due_pkr > 0 && (
            <Button
              variant="electric"
              size="sm"
              className="whitespace-nowrap"
              onClick={() => openRequestModal(p.id)}
            >
              Request payment
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="student" title="Fees & Payments">
      {enrollments.length === 0 && <NotEnrolledNotice />}
      <StatRow>
        <StatWidget label="Total due" value={formatPKR(totalDue)} />
        <StatWidget label="Total paid" value={formatPKR(totalPaid)} />
        <StatWidget
          label="Next due date"
          value={nextDue?.due_date ?? "—"}
          meta={nextDue ? formatPKR(nextDue.due_pkr) : "No dues"}
        />
        <StatWidget
          label="Pending requests"
          value={requests.filter((r) => r.status === "pending").length}
          meta="Awaiting review"
        />
      </StatRow>

      <Widget
        title="My fee accounts"
        countText={`${visiblePayments.length} accounts`}
        rightSlot={
          payableAccounts.length > 0 ? (
            <Button variant="volt" size="sm" onClick={() => openRequestModal()}>
              Request payment
            </Button>
          ) : undefined
        }
      >
        <DataTable columns={columns} rows={visiblePayments} rowKey={(p) => p.id} />
      </Widget>

      <Widget title="How to pay">
        {instructions.trim() ? (
          <p className="text-[15px] text-ink whitespace-pre-wrap">{instructions}</p>
        ) : (
          <p className="text-[15px] text-muted">
            The academy will share payment details — message the admin from
            Messages if you need them now.
          </p>
        )}
      </Widget>

      <Widget
        title="Payment requests"
        countText={`${requests.length} submitted`}
      >
        {requests.length === 0 ? (
          <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
            No payment requests yet. Use &ldquo;Request payment&rdquo; on a fee
            account with dues to submit one for review.
          </p>
        ) : (
          <div className="space-y-2.5">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] text-ink">
                    {formatPKR(r.amount_pkr)} · {r.instalment_label || r.receipt_no}
                  </p>
                  <p className="text-[13px] text-muted mt-0.5">
                    {r.created_at}
                    {r.reference ? ` · Ref: ${r.reference}` : ""}
                    {r.note ? ` · ${r.note}` : ""}
                  </p>
                </div>
                <StatusPill tone={requestStatusTone(r.status)}>
                  {r.status === "pending" ? "Awaiting review" : r.status}
                </StatusPill>
              </div>
            ))}
          </div>
        )}
      </Widget>

      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request a payment"
        subtitle="The academy reviews and confirms received payments"
      >
        <form onSubmit={handleRequest} className="space-y-4">
          <Select
            label="Fee account"
            value={selectedPaymentId}
            onChange={(e) => {
              setSelectedPaymentId(e.target.value);
              const account = payments.find((p) => p.id === e.target.value);
              if (account && account.due_pkr > 0) setAmount(String(account.due_pkr));
            }}
            options={payments.map((p) => ({
              value: p.id,
              label: `${p.receipt_no} — Due ${formatPKR(p.due_pkr)}`,
            }))}
          />
          <Input
            label="Amount paid (PKR)"
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={error}
          />
          <Input
            label="Transaction / reference ID"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. bank txn id, wallet ref…"
          />
          <Textarea
            label="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Bank transfer ref, instalment plan request…"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRequestOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="electric" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit request"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title="Fee receipt"
        subtitle={receiptPayment?.receipt_no}
      >
        {receiptPayment && (
          <ReceiptView
            payment={receiptPayment}
            student={currentProfile}
            batch={batches.find((b) => b.id === receiptPayment.batch_id)}
          />
        )}
      </Modal>
    </AppShell>
  );
}
