"use client";

import { useEffect, useMemo, useState } from "react";
import { modalInputClass } from "@/components/ui/floating-modal";
import { ResponsiveFilterShell } from "@/components/ui/responsive-filter-shell";
import {
  monthBounds,
  toYmd,
  ymdToMonthValue,
} from "@/lib/availability-dates";
import type { Booking, Room, RoomCategory, TravelAgent } from "@/lib/types";
import {
  EMPTY_BOOKINGS_ADVANCED_FILTERS,
  type BookingsAdvancedFilters,
} from "@/components/admin/bookings/booking-filters";

export type { BookingsAdvancedFilters };

type Props = {
  open: boolean;
  onClose: () => void;
  categories: RoomCategory[];
  rooms: Room[];
  travelAgents: TravelAgent[];
  initial: BookingsAdvancedFilters;
  onApply: (values: BookingsAdvancedFilters) => void;
};

const STATUS_OPTIONS: { value: Booking["status"]; label: string }[] = [
  { value: "provisional", label: "Provisional" },
  { value: "confirmed", label: "Confirmed" },
  { value: "complementary", label: "Complementary" },
  { value: "checked-in", label: "Checked in" },
  { value: "checked-out", label: "Checked out" },
  { value: "cancelled", label: "Cancelled" },
];

function monthInclusiveEnd(ym: string): { from: string; to: string } {
  const { checkIn } = monthBounds(ym);
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0);
  return { from: checkIn, to: toYmd(last) };
}

export function BookingsFiltersModal({
  open,
  onClose,
  categories,
  rooms,
  travelAgents,
  initial,
  onApply,
}: Props) {
  const [values, setValues] = useState<BookingsAdvancedFilters>(initial);

  useEffect(() => {
    if (!open) return;
    setValues(initial);
  }, [open, initial]);

  const sortedRooms = useMemo(
    () => [...rooms].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })),
    [rooms],
  );

  const activeAgents = useMemo(
    () => [...travelAgents].sort((a, b) => a.agencyName.localeCompare(b.agencyName)),
    [travelAgents],
  );

  function set<K extends keyof BookingsAdvancedFilters>(key: K, value: BookingsAdvancedFilters[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function toggleStatus(status: Booking["status"]) {
    setValues((prev) => {
      const has = prev.statuses.includes(status);
      return {
        ...prev,
        statuses: has
          ? prev.statuses.filter((s) => s !== status)
          : [...prev.statuses, status],
      };
    });
  }

  function applyStayMonth(ym: string) {
    if (!ym) return;
    const { from, to } = monthInclusiveEnd(ym);
    setValues((prev) => ({ ...prev, stayFromYmd: from, stayToYmd: to }));
  }

  function handleClear() {
    setValues({ ...EMPTY_BOOKINGS_ADVANCED_FILTERS });
  }

  function handleApply() {
    onApply(values);
    onClose();
  }

  return (
    <ResponsiveFilterShell
      open={open}
      onClose={onClose}
      title="Advanced filters"
      description="Filter by stay dates, room, agent, status, and more."
      modalSize="wide"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary h-10 px-4">
            Cancel
          </button>
          <button type="button" onClick={handleClear} className="btn-secondary h-10 px-4">
            Clear all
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
            Stay dates
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Show reservations that overlap this check-in / check-out window.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Stay from
              <input
                type="date"
                className={modalInputClass}
                value={values.stayFromYmd}
                onChange={(e) => set("stayFromYmd", e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              To
              <input
                type="date"
                className={modalInputClass}
                value={values.stayToYmd}
                min={values.stayFromYmd || undefined}
                onChange={(e) => set("stayToYmd", e.target.value)}
              />
            </label>
          </div>
          <label className="mt-3 block max-w-xs text-sm font-medium text-slate-700 dark:text-slate-300">
            Jump to month
            <input
              type="month"
              className={modalInputClass}
              value={
                values.stayFromYmd ? ymdToMonthValue(values.stayFromYmd) : ""
              }
              onChange={(e) => applyStayMonth(e.target.value)}
            />
          </label>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Room category
            <select
              className={modalInputClass}
              value={values.categoryId}
              onChange={(e) => set("categoryId", e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Room
            <select
              className={modalInputClass}
              value={values.roomId}
              onChange={(e) => set("roomId", e.target.value)}
            >
              <option value="">All rooms</option>
              {sortedRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.number}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Travel agent / source
            <select
              className={modalInputClass}
              value={values.travelAgentId}
              onChange={(e) => set("travelAgentId", e.target.value)}
            >
              <option value="">All sources</option>
              <option value="__walkin__">Walk-in only</option>
              {activeAgents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.agencyName}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Booking status
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const on = values.statuses.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleStatus(opt.value)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    on
                      ? "border-emerald-700 bg-emerald-800 text-white dark:border-emerald-600 dark:bg-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">Leave unset to include every status.</p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Minimum pax
            <select
              className={modalInputClass}
              value={String(values.minPax)}
              onChange={(e) => set("minPax", Number(e.target.value))}
            >
              <option value="0">Any group size</option>
              <option value="2">2+ guests</option>
              <option value="3">3+ guests</option>
              <option value="4">4+ guests</option>
            </select>
          </label>
          <label className="flex cursor-pointer items-end gap-3 pb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={values.outstandingOnly}
              onChange={(e) => set("outstandingOnly", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
            />
            Outstanding balance only
          </label>
        </section>
      </div>
    </ResponsiveFilterShell>
  );
}