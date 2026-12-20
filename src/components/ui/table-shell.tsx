import type { ReactNode } from "react";

export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-xl shadow-slate-200/30 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/20">
      <div className="overflow-x-auto overscroll-x-contain">{children}</div>
    </div>
  );
}

export const tableHeadClass =
  "bg-slate-50/90 text-slate-500 dark:bg-slate-800/90 dark:text-slate-400";
export const tableThClass = "admin-table-head";
export const tableTdClass = "admin-table-cell";
export const tableDivideClass = "divide-y divide-slate-200 dark:divide-slate-800";
export const tableBodyDivideClass = "divide-y divide-slate-100 dark:divide-slate-800";
export const tableRowHoverClass = "hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20";