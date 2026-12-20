"use client";

import { Download, Plus } from "lucide-react";
import Link from "next/link";

type Props = {
  shownCount: number;
  totalCount: number;
  onExport: () => void;
};

export function BookingsPageHeader({ shownCount, totalCount, onExport }: Props) {
  return (
    <header className="sticky top-14 z-10 border-b border-slate-200/80 bg-[#f4f6f8]/95 px-4 py-4 backdrop-blur-md sm:px-6 md:top-0 lg:px-8 dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-[1440px] space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 pr-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 sm:text-[11px] dark:text-emerald-400">
              Reservations
            </p>
            <h1 className="mt-1 text-xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[1.75rem] dark:text-white">
              All Bookings
            </h1>
          </div>
          <div className="admin-header-actions">
            <button
              type="button"
              onClick={onExport}
              className="btn-secondary btn-header inline-flex items-center"
              aria-label="Export CSV"
            >
              <Download className="h-3.5 w-3.5 text-slate-500 sm:h-4 sm:w-4" strokeWidth={2} />
              <span className="hidden sm:inline">Export</span>
            </button>
            <Link
              href="/admin/availability"
              className="btn-header inline-flex items-center rounded-xl bg-[#0a5c44] text-xs font-semibold text-white shadow-sm shadow-emerald-900/10 transition hover:bg-[#084a38] sm:text-sm dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.5} />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">New Reservation</span>
            </Link>
          </div>
        </div>
        <p className="hidden text-sm text-slate-500 sm:block dark:text-slate-400">
          Search, filter, and manage reservations ·{" "}
          <span className="font-medium text-slate-600 dark:text-slate-300">
            {shownCount} of {totalCount} shown
          </span>
        </p>
        <p className="text-xs font-medium text-slate-500 sm:hidden dark:text-slate-400">
          {shownCount} of {totalCount} shown
        </p>
      </div>
    </header>
  );
}