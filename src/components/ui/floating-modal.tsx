"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Wider dialog for multi-column forms (default `max-w-lg`). */
  size?: "default" | "wide" | "xl" | "2xl";
};

export function FloatingModal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "default",
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm dark:bg-black/60"
        onClick={onClose}
        aria-label="Close modal"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`relative z-10 flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/5 ${
          size === "2xl"
            ? "max-h-[min(92vh,44rem)] max-w-5xl"
            : size === "xl"
              ? "max-h-[min(88vh,38rem)] max-w-4xl"
              : size === "wide"
                ? "max-h-[min(85vh,34rem)] max-w-3xl"
                : "max-h-[min(85vh,34rem)] max-w-lg"
        }`}
      >
        <div className="shrink-0 border-b border-slate-200/80 px-6 py-4 dark:border-slate-800">
          <ModalHeader title={title} description={description} onClose={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-6 py-6 dark:bg-slate-900">
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-slate-200/80 bg-white/95 px-5 py-4 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-[0_-8px_24px_rgba(0,0,0,0.35)] sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  description,
  onClose,
}: {
  title: string;
  description?: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 id="modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        aria-label="Close"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
}

export const modalInputClass =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

export function ModalFormSection({
  title,
  description,
  children,
  emphasis = false,
  className = "",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border shadow-sm ${
        emphasis
          ? "border-indigo-200/90 bg-white dark:border-indigo-500/30 dark:bg-slate-900/90"
          : "border-slate-200/90 bg-white dark:border-slate-700/80 dark:bg-slate-900/80"
      } ${className}`}
    >
      <div
        className={`border-b px-4 py-3 sm:px-5 ${
          emphasis
            ? "border-indigo-100/80 bg-gradient-to-r from-indigo-50/90 to-white dark:border-indigo-900/40 dark:from-indigo-950/40 dark:to-slate-900"
            : "border-slate-100 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-900/60"
        }`}
      >
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      <div className="space-y-3 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function ModalField({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col ${className ?? "text-sm"}`}>
      <span className="font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required ? (
          <span className="ml-0.5 text-indigo-600 dark:text-indigo-400" aria-hidden>
            *
          </span>
        ) : null}
      </span>
      {hint ? (
        <span className="mt-0.5 block text-xs font-normal leading-snug text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      ) : null}
      {children}
    </label>
  );
}