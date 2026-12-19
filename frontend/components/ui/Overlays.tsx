"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

function useFocusTrap(isOpen: boolean, onClose: () => void) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const el = containerRef.current;

    const focusFirst = () => {
      if (!el) return;
      const field = el.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])'
      );
      if (field) {
        field.focus();
        return;
      }
      const focusable = el.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        el.focus();
      }
    };

    const timer = window.setTimeout(focusFirst, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && el) {
        const focusable = Array.from(
          el.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      prevFocused?.focus();
    };
  }, [isOpen, onClose]);

  return containerRef;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const ref = useFocusTrap(open, onClose);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        className={`w-full ${maxWidth} rounded-panel bg-surface p-6 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2
              id="modal-title"
              className="font-heading text-[20px] font-semibold text-ink"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-[14px] text-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="w-9 h-9 rounded-pill bg-canvas text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric shrink-0"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  widthClass = "max-w-md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  widthClass?: string;
}) {
  const ref = useFocusTrap(open, onClose);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        className={`w-full ${widthClass} bg-surface h-full p-6 overflow-y-auto flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-line">
          <div>
            <h2
              id="drawer-title"
              className="font-heading text-[20px] font-semibold text-ink"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-[14px] text-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="w-9 h-9 rounded-pill bg-canvas text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric shrink-0"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
        <div className="pt-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Popover({
  open,
  onClose,
  children,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={popRef}
      className={`absolute right-0 top-full mt-2 z-40 rounded-widget bg-surface border border-line p-4 shadow-subtle ${className}`}
    >
      {children}
    </div>
  );
}
