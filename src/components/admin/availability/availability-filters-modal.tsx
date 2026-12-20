"use client";

import { useEffect, useMemo, useState } from "react";
import { modalInputClass } from "@/components/ui/floating-modal";
import { ResponsiveFilterShell } from "@/components/ui/responsive-filter-shell";
import {
  addDays,
  monthBounds,
  parseYmd,
  toYmd,
  ymdToMonthValue,
} from "@/lib/availability-dates";
import type { RoomCategory } from "@/lib/types";

export type AvailabilityFiltersApply = {
  fromYmd: string;
  toYmd: string;
  categoryId: string;
  dayPreset: 14 | 30;
};

type Props = {
  open: boolean;
  onClose: () => void;
  categories: RoomCategory[];
  initialFromYmd: string;
  initialToYmd: string;
  initialCategoryId: string;
  initialDayPreset: 14 | 30;
  onApply: (values: AvailabilityFiltersApply) => void;
};

function yearInclusiveRange(year: number): { from: string; to: string } {
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);
  return { from: toYmd(start), to: toYmd(end) };
}

function monthInclusiveEnd(ym: string): { from: string; to: string } {
  const { checkIn } = monthBounds(ym);
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0);
  return { from: checkIn, to: toYmd(last) };
}

export function AvailabilityFiltersModal({
  open,
  onClose,
  categories,
  initialFromYmd,
  initialToYmd,
  initialCategoryId,
  initialDayPreset,
  onApply,
}: Props) {
  const [fromYmd, setFromYmd] = useState(initialFromYmd);
  const [toDate, setToDate] = useState(initialToYmd);
  const [monthYm, setMonthYm] = useState("");
  const [year, setYear] = useState(
    initialFromYmd ? String(parseYmd(initialFromYmd).getFullYear()) : "2026",
  );
  const [categoryId, setCategoryId] = useState("");
  const [dayPreset, setDayPreset] = useState<14 | 30>(14);

  useEffect(() => {
    if (!open) return;
    setFromYmd(initialFromYmd);
    setToDate(initialToYmd);
    setMonthYm(initialFromYmd ? ymdToMonthValue(initialFromYmd) : "");
    setYear(
      initialFromYmd
        ? String(parseYmd(initialFromYmd).getFullYear())
        : "2026",
    );
    setCategoryId(initialCategoryId);
    setDayPreset(initialDayPreset);
  }, [
    open,
    initialFromYmd,
    initialToYmd,
    initialCategoryId,
    initialDayPreset,
  ]);

  const yearOptions = useMemo(() => {
    const anchor = initialFromYmd
      ? parseYmd(initialFromYmd).getFullYear()
      : 2026;
    return Array.from({ length: 7 }, (_, i) => anchor - 2 + i);
  }, [initialFromYmd]);

  function applyMonthJump(ym: string) {
    if (!ym) return;
    const { from, to } = monthInclusiveEnd(ym);
    setFromYmd(from);
    setToDate(to);
    setMonthYm(ym);
    setYear(ym.slice(0, 4));
  }

  function applyYearJump(y: number) {
    const { from, to } = yearInclusiveRange(y);
    setFromYmd(from);
    setToDate(to);
    setYear(String(y));
    setMonthYm("");
  }

  function handleApply() {
    if (!fromYmd) return;
    const from = fromYmd;
    const to =
      toDate && toDate >= from
        ? toDate
        : toYmd(addDays(parseYmd(from), dayPreset - 1));
    onApply({ fromYmd: from, toYmd: to, categoryId, dayPreset });
    onClose();
  }

  function handleClear() {
    const y = initialFromYmd
      ? parseYmd(initialFromYmd).getFullYear()
      : 2026;
    const jan = `${y}-01-01`;
    const dec = `${y}-12-31`;
    setFromYmd(jan);
    setToDate(dec);
    setMonthYm("");
    setYear(String(y));
    setCategoryId("");
    setDayPreset(14);
  }

  return (
    <ResponsiveFilterShell
      open={open}
      onClose={onClose}
      title="Advanced filters"
      description="Set the calendar range, jump by month or year, and narrow by category."
      modalSize="wide"
      insetLeft="4.75rem"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary h-10 px-4">
            Cancel
          </button>
          <button type="button" onClick={handleClear} className="btn-secondary h-10 px-4">
            Clear
          </button>
          <button type="button" onClick={handleApply} className="btn-primary h-10 px-4">
            Apply filters
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Date range
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              From
              <input
                type="date"
                className={modalInputClass}
                value={fromYmd}
                onChange={(e) => setFromYmd(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              To
              <input
                type="date"
                className={modalInputClass}
                value={toDate}
                min={fromYmd || undefined}
                onChange={(e) => setToDate(e.target.value)}
              />
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick jump
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Month
              <input
                type="month"
                className={modalInputClass}
                value={monthYm}
                onChange={(e) => applyMonthJump(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Year
              <div className="mt-1 flex gap-2">
                <select
                  className={modalInputClass}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => applyYearJump(Number(year))}
                  className="btn-secondary h-10 shrink-0 px-3 text-sm"
                >
                  Go
                </button>
              </div>
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Calendar view
          </h3>
          <div className="mt-3 flex gap-2">
            {([14, 30] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDayPreset(n)}
                className={`h-10 flex-1 rounded-xl border text-sm font-semibold transition ${
                  dayPreset === n
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {n === 14 ? "2 weeks" : "30 days"}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Applies from the <strong>From</strong> date when you click Apply (To is recalculated for
            the preset unless you set a custom range above).
          </p>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Room category
          </h3>
          <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Show only
            <select
              className={modalInputClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </section>
      </div>
    </ResponsiveFilterShell>
  );
}