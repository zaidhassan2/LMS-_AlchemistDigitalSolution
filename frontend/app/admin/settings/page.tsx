"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsView } from "@/components/domain/SettingsView";
import { useAppStore } from "@/lib/store";
import * as enrollApi from "@/lib/api/enrollments";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/FormControls";

export default function AdminSettingsPage() {
  const { scope, pushToast } = useAppStore();
  const [instructions, setInstructions] = useState("");
  const [saved, setSaved] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    enrollApi
      .adminGetPaymentInstructions(scope)
      .then((v) => {
        setInstructions(v);
        setSaved(v);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scope]);

  const dirty = instructions !== saved;

  const handleSave = async () => {
    if (saving || !dirty) return;
    setSaving(true);
    try {
      const v = await enrollApi.adminSetPaymentInstructions(scope, instructions);
      setInstructions(v);
      setSaved(v);
      pushToast("Payment instructions saved.", "mint");
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : "Could not save instructions.",
        "rose"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell role="admin" title="Settings">
      <SettingsView role="admin" />
      <Widget
        title="Payment instructions"
        countText="Shown to students on the Fees page"
        rightSlot={
          <Button
            variant="volt"
            size="sm"
            disabled={!dirty || saving || loading}
            onClick={() => void handleSave()}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      >
        <Textarea
          label="How students should pay (plain text)"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder={"e.g. Bank: Meezan Bank · Account title: Forgeline Academy · IBAN: PK36…\nOr visit the front desk at Johar Town campus."}
          disabled={loading}
        />
        <p className="text-[13px] text-muted mt-2">
          Rendered as plain text — no HTML. Leave empty to show the default
          &ldquo;message the admin&rdquo; hint instead.
        </p>
      </Widget>
    </AppShell>
  );
}
