"use client";

import React, { useId } from "react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  hideLabel?: boolean;
}

export function Input({
  label,
  error,
  hint,
  hideLabel = false,
  className = "",
  id,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label
        htmlFor={inputId}
        className={
          hideLabel
            ? "sr-only"
            : "text-[14px] font-semibold text-ink"
        }
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-err` : undefined}
        className={`h-11 w-full rounded-row bg-surface border px-3.5 text-[15px] text-ink placeholder:text-muted transition-colors ${
          error ? "border-rose" : "border-line focus:border-electric"
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={`${inputId}-err`} className="text-[13px] font-medium text-rose">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hideLabel?: boolean;
  options: { value: string; label: string }[];
}

export function Select({
  label,
  error,
  hideLabel = false,
  options,
  className = "",
  id,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label
        htmlFor={selectId}
        className={hideLabel ? "sr-only" : "text-[14px] font-semibold text-ink"}
      >
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        className={`h-11 w-full rounded-row bg-surface border px-3.5 text-[15px] text-ink transition-colors ${
          error ? "border-rose" : "border-line focus:border-electric"
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-[13px] font-medium text-rose">{error}</p>}
    </div>
  );
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function Textarea({
  label,
  error,
  className = "",
  id,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const areaId = id || autoId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label htmlFor={areaId} className="text-[14px] font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={areaId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-row bg-surface border p-3.5 text-[15px] text-ink placeholder:text-muted transition-colors min-h-[100px] ${
          error ? "border-rose" : "border-line focus:border-electric"
        } ${className}`}
        {...props}
      />
      {error && <p className="text-[13px] font-medium text-rose">{error}</p>}
    </div>
  );
}
