"use client";

import React from "react";
import { CheckCircle2, Info, AlertCircle, X } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function ToastRegion() {
  const { toasts, dismissToast } = useAppStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneCls =
          toast.tone === "mint"
            ? "bg-ink text-white border-l-4 border-mint"
            : toast.tone === "rose"
            ? "bg-ink text-white border-l-4 border-rose"
            : "bg-ink text-white border-l-4 border-volt";

        const Icon =
          toast.tone === "mint"
            ? CheckCircle2
            : toast.tone === "rose"
            ? AlertCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-row px-4 py-3 text-[14px] font-medium ${toneCls}`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={18} strokeWidth={1.75} className="shrink-0 text-volt" />
              <span>{toast.title}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="text-white/70 hover:text-white"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
