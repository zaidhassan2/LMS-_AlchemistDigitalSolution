"use client";

import React from "react";
import { Modal } from "./Overlays";
import { Button } from "./Button";

// Destructive actions must name the item being deleted.
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  itemName,
  confirmLabel = "Delete",
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-[15px] text-text leading-relaxed">
        This will permanently remove{" "}
        <strong className="text-ink">&ldquo;{itemName}&rdquo;</strong>. This
        action cannot be undone.
      </p>
      <div className="flex justify-end gap-2 pt-5">
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="electric"
          className="!bg-rose hover:!opacity-90"
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
