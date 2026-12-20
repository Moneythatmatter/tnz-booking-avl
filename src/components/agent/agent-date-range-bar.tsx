"use client";

import { CalendarRange, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { ResponsiveFilterShell } from "@/components/ui/responsive-filter-shell";
import { addDays, monthBounds, toYmd, ymdToMonthValue } from "@/lib/availability-dates";

const labelClass = "text-sm font-medium text-slate-600 dark:text-slate-400";
const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-950";

type Props = {
  checkIn: string;
  checkOut: string;
  rangeLabel: string;
  rangeError: string | null;
  onCheckIn: (v: string) => void;
  onCheckOut: (v: string) => void;
  presets?: AgentRangePreset[];
};

export type AgentRangePreset =
  | { label: string; kind: "nights"; nights: number }
  | { label: string; kind: "month" };

export const AGENT_RANGE_PRESETS: AgentRangePreset[] = [
  { label: "1 week", kind: "nights", nights: 7 },
  { label: "2 weeks", kind: "nights", nights: 14 },
  { label: "Month", kind: "month" },
];

export function AgentDateRangeBar({
  checkIn,
  checkOut,
  rangeLabel,
  rangeError,
  onCheckIn,
  onCheckOut,
  presets = AGENT_RANGE_PRESETS,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  function applyPreset(preset: AgentRangePreset) {
    if (preset.kind === "month") {
      const ym = toYmd(new Date()).slice(0, 7);
      const { checkIn: start, checkOut: end } = monthBounds(ym);
      if (start && end) {
        onCheckIn(start);
        onCheckOut(end);
      }
      return;
    }
    const start = new Date();
    onCheckIn(toYmd(start));
    onCheckOut(toYmd(addDays(start, preset.nights)));
  }

  return (
    <>
      <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <CalendarRange className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Date range
              </p>
              <p className="truncate text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {rangeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label="Filter date range"
            title="Filter"
            className="btn-secondary inline-flex h-9 w-9 shrink-0 items-center justify-center !p-0 text-slate-600 dark:text-slate-300"
          >
            <SlidersHorizontal className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={2} aria-hidden />
          </button>
        </div>
        {rangeError ? (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">{rangeError}</p>
        ) : null}
      </div>

      <ResponsiveFilterShell
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Date range"
        description="Choose dates or use a quick preset."
        footer={
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className="btn-primary ml-auto h-10 w-full px-4 text-sm sm:w-auto"
            disabled={!!rangeError}
          >
            Done
          </button>
        }
      >
        <AgentDateRangeFields
          checkIn={checkIn}
          checkOut={checkOut}
          rangeError={rangeError}
          presets={presets}
          onCheckIn={onCheckIn}
          onCheckOut={onCheckOut}
          onApplyPreset={applyPreset}
        />
      </ResponsiveFilterShell>
    </>
  );
}

function AgentDateRangeFields({
  checkIn,
  checkOut,
  rangeError,
  presets,
  onCheckIn,
  onCheckOut,
  onApplyPreset,
}: {
  checkIn: string;
  checkOut: string;
  rangeError: string | null;
  presets: AgentRangePreset[];
  onCheckIn: (v: string) => void;
  onCheckOut: (v: string) => void;
  onApplyPreset: (preset: AgentRangePreset) => void;
}) {
  return (
    <div className="space-y-5">
      <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
        {checkIn && checkOut ? (
          <>
            {checkIn} → {checkOut}
          </>
        ) : (
          "Select check-in and check-out"
        )}
      </p>

      <label className="block">
        <span className={labelClass}>Month</span>
        <input
          type="month"
          value={ymdToMonthValue(checkIn)}
          onChange={(e) => {
            const { checkIn: start, checkOut: end } = monthBounds(e.target.value);
            if (start && end) {
              onCheckIn(start);
              onCheckOut(end);
            }
          }}
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>From</span>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => onCheckIn(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>To</span>
          <input
            type="date"
            value={checkOut}
            onChange={(e) => onCheckOut(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <div>
        <span className={labelClass}>Quick select</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onApplyPreset(p)}
              className="btn-secondary h-10 px-4 text-xs"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {rangeError ? (
        <p className="text-sm text-red-600 dark:text-red-400">{rangeError}</p>
      ) : null}
    </div>
  );
}