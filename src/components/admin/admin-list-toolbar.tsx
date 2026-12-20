"use client";

import { Search, SlidersHorizontal } from "lucide-react";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  onOpenFilters?: () => void;
  activeFilterCount?: number;
};

export function AdminListToolbar({
  search,
  onSearchChange,
  placeholder = "Search…",
  onOpenFilters,
  activeFilterCount = 0,
}: Props) {
  return (
    <div className="flex flex-row items-center gap-2 border-b border-slate-100 p-3 sm:gap-3 sm:p-4 dark:border-slate-800">
      <label className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="h-9 w-full rounded-lg border border-slate-200/90 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-xs placeholder:text-slate-400 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:h-10"
        />
      </label>
      {onOpenFilters ? (
        <button
          type="button"
          onClick={onOpenFilters}
          aria-label="Filters"
          title="Filters"
          className="btn-secondary relative inline-flex h-9 w-9 shrink-0 items-center justify-center !p-0 text-slate-600 dark:text-slate-300 sm:h-10 sm:w-10"
        >
          <SlidersHorizontal className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={2} aria-hidden />
          {activeFilterCount > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      ) : null}
    </div>
  );
}