"use client";

import React from "react";
import { ArrowRight } from "lucide-react";

type ButtonVariant = "electric" | "volt" | "ink" | "outline" | "ghost" | "white";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  electric: "bg-electric text-white hover:opacity-95",
  volt: "bg-volt text-ink hover:opacity-95",
  ink: "bg-ink text-white hover:bg-graphite",
  white: "bg-surface text-ink hover:bg-electric-50",
  outline:
    "bg-transparent text-ink border border-line hover:bg-electric-50 hover:border-electric",
  ghost: "bg-transparent text-text hover:bg-electric-50 hover:text-electric",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[14px]",
  md: "h-11 px-5 text-[15px]",
  lg: "h-12 px-6 text-[16px]",
};

export function Button({
  variant = "electric",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-transform duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ArrowCircle({
  tone = "volt",
  size = "md",
  rotateOnGroupHover = false,
  className = "",
}: {
  tone?: "volt" | "ink" | "white" | "electric";
  size?: "sm" | "md" | "lg";
  rotateOnGroupHover?: boolean;
  className?: string;
}) {
  const toneCls =
    tone === "volt"
      ? "bg-volt text-ink"
      : tone === "ink"
      ? "bg-ink text-white"
      : tone === "electric"
      ? "bg-electric text-white"
      : "bg-surface text-ink";

  const sizeCls =
    size === "sm"
      ? "w-8 h-8"
      : size === "lg"
      ? "w-12 h-12"
      : "w-10 h-10";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-pill shrink-0 transition-transform duration-200 ${
        rotateOnGroupHover ? "group-hover:-rotate-45" : ""
      } ${toneCls} ${sizeCls} ${className}`}
    >
      <ArrowRight size={size === "sm" ? 16 : 20} strokeWidth={1.75} />
    </span>
  );
}

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  hasDot?: boolean;
}

export function IconButton({
  label,
  active = false,
  hasDot = false,
  className = "",
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`relative inline-flex items-center justify-center w-11 h-11 rounded-pill transition-colors duration-150 active:scale-[0.97] ${
        active
          ? "bg-electric-50 text-electric"
          : "bg-surface text-text hover:bg-electric-50 hover:text-electric"
      } ${className}`}
      {...props}
    >
      {children}
      {hasDot && (
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-pill bg-volt ring-2 ring-surface"
        />
      )}
    </button>
  );
}
