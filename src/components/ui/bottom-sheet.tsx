"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Uncover the left strip (e.g. fixed admin sidebar). */
  insetLeft?: string;
  compact?: boolean;
};

export function BottomSheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  insetLeft,
  compact = false,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const shellClass = insetLeft
    ? "fixed bottom-0 right-0 top-0 z-40 flex flex-col justify-end max-md:left-0 md:left-[4.75rem]"
    : "fixed inset-0 z-50 flex flex-col justify-end";

  return (
    <div className={shellClass}>
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] dark:bg-black/55"
        onClick={onClose}
        aria-label="Close panel"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bottom-sheet-title"
        className={`relative flex w-full flex-col overflow-hidden border-t border-slate-200/90 bg-slate-50 shadow-[0_-20px_60px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-950 dark:shadow-[0_-20px_60px_rgba(0,0,0,0.45)] ${
          compact ? "max-h-[min(82vh,42rem)]" : "max-h-[min(92vh,56rem)]"
        }`}
      >
        <div className={`flex shrink-0 justify-center ${compact ? "pt-2" : "pt-2.5 sm:pt-3"}`}>
          <span
            className="h-1 w-10 rounded-full bg-slate-300/90 dark:bg-slate-600"
            aria-hidden
          />
        </div>
        <div
          className={`shrink-0 border-b border-slate-200/80 dark:border-slate-800 ${
            compact ? "px-4 py-2.5 sm:px-6" : "px-5 pb-4 pt-1 sm:px-8"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="bottom-sheet-title"
                className={`font-semibold text-slate-900 dark:text-slate-100 ${
                  compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"
                }`}
              >
                {title}
              </h2>
              {description ? (
                <p
                  className={`text-slate-500 dark:text-slate-400 ${
                    compact ? "mt-0.5 text-xs sm:text-sm" : "mt-1 text-sm"
                  }`}
                >
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${
            compact ? "px-4 py-3 sm:px-6 sm:py-4" : "px-5 py-5 sm:px-8 sm:py-6"
          }`}
        >
          {children}
        </div>
        {footer ? (
          <div
            className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white shadow-[0_-8px_24px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_-8px_24px_rgba(0,0,0,0.35)] ${
              compact ? "px-4 py-3 sm:px-6" : "gap-3 px-5 py-4 sm:px-8"
            }`}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}