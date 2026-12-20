"use client";

import {
  BedDouble,
  CalendarRange,
  ChevronDown,
  Minus,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { modalInputClass } from "@/components/ui/floating-modal";
import { parseYmd } from "@/lib/availability-dates";
import { PROVISIONAL_HOLD_DAYS } from "@/lib/bookings/provisional-hold";
import { formatCurrency } from "@/lib/format";
import { matchesSearch } from "@/lib/list-search";
import type { quoteSegmentStay } from "@/lib/segment-rate-quote";
import type { AddOn, AddOnChargeType, Room, TravelAgent } from "@/lib/types";

/** Shared height for text inputs, selects, dates, search, and toggles in this form. */
const CONTROL_H = "h-9";

const compactInputClass = `box-border ${CONTROL_H} w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm leading-tight text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500`;

type QuoteResult = ReturnType<typeof quoteSegmentStay> | null;

type Props = {
  formId: string;
  onSubmit: (e: FormEvent) => void;
  error: string | null;
  success: string | null;
  guestName: string;
  onGuestNameChange: (v: string) => void;
  guestEmail: string;
  onGuestEmailChange: (v: string) => void;
  nationality: string;
  onNationalityChange: (v: string) => void;
  remark: string;
  onRemarkChange: (v: string) => void;
  pax: string;
  onPaxChange: (v: string) => void;
  room: Room | null;
  categoryName?: string;
  checkIn: string;
  onCheckInChange: (v: string) => void;
  checkOut: string;
  onCheckOutChange: (v: string) => void;
  travelAgentId: string;
  onTravelAgentIdChange: (v: string) => void;
  activeTravelAgents: TravelAgent[];
  getMarketSegmentLabel: (segmentId: string) => string;
  bookingStatus: "provisional" | "confirmed" | "complementary";
  onBookingStatusChange: (v: "provisional" | "confirmed" | "complementary") => void;
  agentSelected: boolean;
  segmentLabel?: string;
  quote: QuoteResult;
  activeAddOns: AddOn[];
  addOnQty: Record<string, number>;
  onAddOnQtyChange: (addOnId: string, quantity: number) => void;
};

export function CreateBookingForm({
  formId,
  onSubmit,
  error,
  success,
  guestName,
  onGuestNameChange,
  guestEmail,
  onGuestEmailChange,
  nationality,
  onNationalityChange,
  remark,
  onRemarkChange,
  pax,
  onPaxChange,
  room,
  categoryName = "",
  checkIn,
  onCheckInChange,
  checkOut,
  onCheckOutChange,
  travelAgentId,
  onTravelAgentIdChange,
  activeTravelAgents,
  getMarketSegmentLabel,
  bookingStatus,
  onBookingStatusChange,
  agentSelected,
  segmentLabel,
  quote,
  activeAddOns,
  addOnQty,
  onAddOnQtyChange,
}: Props) {
  const maxPax = room?.capacity ?? 20;
  const paxNum = Math.min(maxPax, Math.max(1, Number(pax) || 1));

  function adjustPax(delta: number) {
    onPaxChange(String(Math.min(maxPax, Math.max(1, paxNum + delta))));
  }

  const nights = useMemo(() => stayNights(checkIn, checkOut), [checkIn, checkOut]);

  const addOnSubtotal = useMemo(
    () =>
      activeAddOns.reduce((sum, a) => {
        const q = addOnQty[a.id] ?? 0;
        return q > 0 ? sum + a.price * q : sum;
      }, 0),
    [activeAddOns, addOnQty],
  );

  const roomTotal = quote && quote.ok ? quote.total : 0;
  const grandTotal = roomTotal + addOnSubtotal;

  return (
    <form id={formId} onSubmit={onSubmit}>
      <FormAlerts error={error} success={success} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23.5rem]">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03] dark:border-slate-700 dark:bg-slate-900/40 dark:ring-white/[0.04]">
          <div className="space-y-4 px-4 py-4 sm:px-5">
            <section>
              <SectionHeading title="Guest" />
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <Field label="Full name" required className="lg:col-span-4">
                  <input
                    required
                    autoComplete="name"
                    placeholder="Guest name"
                    className={compactInputClass}
                    value={guestName}
                    onChange={(e) => onGuestNameChange(e.target.value)}
                  />
                </Field>
                <Field label="Email" className="lg:col-span-3">
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="guest@example.com"
                    className={compactInputClass}
                    value={guestEmail}
                    onChange={(e) => onGuestEmailChange(e.target.value)}
                  />
                </Field>
                <Field label="Nationality" required className="lg:col-span-3">
                  <input
                    required
                    list="booking-nationality-list"
                    autoComplete="country-name"
                    placeholder="e.g. Indian"
                    className={compactInputClass}
                    value={nationality}
                    onChange={(e) => onNationalityChange(e.target.value)}
                  />
                  <datalist id="booking-nationality-list">
                    {NATIONALITY_SUGGESTIONS.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Pax" required className="lg:col-span-2">
                  <PaxStepper
                    value={paxNum}
                    max={maxPax}
                    onDecrement={() => adjustPax(-1)}
                    onIncrement={() => adjustPax(1)}
                    onChange={(n) => onPaxChange(String(n))}
                  />
                </Field>
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800 dark:ring-slate-700">
                  <CalendarRange className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </span>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Stay
                </p>
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
                <Field label="Check-in" required inline className="min-w-[11rem] flex-1 sm:max-w-[15rem]">
                  <input
                    required
                    type="date"
                    className={compactInputClass}
                    value={checkIn}
                    onChange={(e) => onCheckInChange(e.target.value)}
                  />
                </Field>
                <Field label="Check-out" required inline className="min-w-[11rem] flex-1 sm:max-w-[15rem]">
                  <input
                    required
                    type="date"
                    className={compactInputClass}
                    value={checkOut}
                    onChange={(e) => onCheckOutChange(e.target.value)}
                  />
                </Field>
              </div>
              {nights > 0 ? (
                <p className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm dark:bg-indigo-500">
                  {nights} night{nights === 1 ? "" : "s"}
                </p>
              ) : null}
            </div>

            <FormDivider />

            <section className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
              <Field label="Travel agent">
                <TravelAgentSearchPicker
                  travelAgentId={travelAgentId}
                  agents={activeTravelAgents}
                  getMarketSegmentLabel={getMarketSegmentLabel}
                  onChange={onTravelAgentIdChange}
                />
              </Field>
              <Field label="Status" required>
                <StatusToggle value={bookingStatus} onChange={onBookingStatusChange} />
                {bookingStatus === "provisional" ? (
                  <p className="mt-1.5 text-xs text-amber-800 dark:text-amber-200/90">
                    Confirm or cancel within {PROVISIONAL_HOLD_DAYS} days — overdue holds
                    appear under Dashboard → Alerts.
                  </p>
                ) : null}
              </Field>
              <div className="lg:col-span-2">
                <SectionHeading title="Add-ons" />
                <div className="mt-2.5">
                  <BookingAddOnPicker
                    addOns={activeAddOns}
                    quantities={addOnQty}
                    onQuantityChange={onAddOnQtyChange}
                    disabled={!checkIn}
                    showSubtotal={false}
                    compact
                  />
                </div>
              </div>
              <Field label="Internal remark" className="lg:col-span-2">
                <textarea
                  rows={2}
                  aria-label="Remarks"
                  placeholder="Late arrival, VIP, dietary needs…"
                  className={`${compactInputClass} min-h-[4.5rem] !h-auto resize-none py-2`}
                  value={remark}
                  onChange={(e) => onRemarkChange(e.target.value)}
                />
              </Field>
            </section>
          </div>
        </div>

        <aside className="lg:sticky lg:top-0">
          <BookingSummaryAside
            room={room}
            categoryName={categoryName}
            checkIn={checkIn}
            checkOut={checkOut}
            nights={nights}
            pax={paxNum}
            guestName={guestName}
            guestEmail={guestEmail}
            nationality={nationality}
            agentSelected={agentSelected}
            segmentLabel={segmentLabel}
            quote={quote}
            activeAddOns={activeAddOns}
            addOnQty={addOnQty}
            addOnSubtotal={addOnSubtotal}
            grandTotal={grandTotal}
          />
        </aside>
      </div>
    </form>
  );
}

function stayNights(checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut || checkOut <= checkIn) return 0;
  return Math.round((parseYmd(checkOut).getTime() - parseYmd(checkIn).getTime()) / 86_400_000);
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>
      ) : null}
    </div>
  );
}

function FormDivider() {
  return <hr className="border-0 border-t border-slate-100 dark:border-slate-800" />;
}

function Field({
  label,
  required,
  inline = false,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  inline?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const labelEl = (
    <span
      className={`text-xs font-medium text-slate-600 dark:text-slate-300 ${
        inline ? "shrink-0 whitespace-nowrap" : ""
      }`}
    >
      {label}
      {required ? (
        <span className="ml-0.5 text-indigo-500" aria-hidden>
          *
        </span>
      ) : null}
    </span>
  );

  if (inline) {
    return (
      <label className={`flex items-center gap-2 ${className}`}>
        {labelEl}
        <div className="min-w-0 flex-1">{children}</div>
      </label>
    );
  }

  return (
    <label className={`block ${className}`}>
      {labelEl}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function BookingSummaryAside({
  room,
  categoryName,
  checkIn,
  checkOut,
  nights,
  pax,
  guestName,
  guestEmail,
  nationality,
  agentSelected,
  segmentLabel,
  quote,
  activeAddOns,
  addOnQty,
  addOnSubtotal,
  grandTotal,
}: {
  room: Room | null;
  categoryName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  pax: number;
  guestName: string;
  guestEmail: string;
  nationality: string;
  agentSelected: boolean;
  segmentLabel?: string;
  quote: QuoteResult;
  activeAddOns: AddOn[];
  addOnQty: Record<string, number>;
  addOnSubtotal: number;
  grandTotal: number;
}) {
  const selectedAddOns = activeAddOns.filter((a) => (addOnQty[a.id] ?? 0) > 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg shadow-slate-200/50 ring-1 ring-slate-900/[0.04] dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/30 dark:ring-white/[0.06]">
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 px-5 py-3.5 text-white">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
            <BedDouble className="h-[1.125rem] w-[1.125rem] text-white" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold tracking-tight">Room {room?.number ?? "—"}</p>
            <p className="mt-1 inline-flex max-w-full flex-wrap items-center gap-1.5 text-xs text-indigo-100">
              <span className="rounded-md bg-white/15 px-2 py-0.5 font-medium">
                {categoryName || "Category"}
              </span>
              {room ? (
                <span className="text-indigo-200/90">Up to {room.capacity} guests</span>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100/90 px-5 dark:divide-slate-800">
          <SummaryLine label="Guest">
            {guestName.trim() ? (
              <span className="block max-w-[12.5rem] truncate text-[15px] font-semibold text-slate-900 dark:text-slate-50">
                {guestName.trim()}
              </span>
            ) : (
              <SummaryPill>Not set</SummaryPill>
            )}
          </SummaryLine>
          <SummaryLine label="Email">
            {guestEmail.trim() ? (
              <span className="block max-w-[12.5rem] truncate text-[15px] font-medium text-slate-800 dark:text-slate-100">
                {guestEmail.trim()}
              </span>
            ) : (
              <SummaryPill>Not set</SummaryPill>
            )}
          </SummaryLine>
          <SummaryLine label="Nationality">
            {nationality.trim() ? (
              <span className="block max-w-[12.5rem] truncate text-[15px] font-semibold text-slate-900 dark:text-slate-50">
                {nationality.trim()}
              </span>
            ) : (
              <SummaryPill>Not set</SummaryPill>
            )}
          </SummaryLine>
          <SummaryLine label="Dates">
            {checkIn && checkOut ? (
              <span className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-[15px] tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatSummaryDate(checkIn)}
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden>
                  →
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatSummaryDate(checkOut)}
                </span>
              </span>
            ) : (
              <SummaryPill>Not set</SummaryPill>
            )}
          </SummaryLine>
          <SummaryLine label="Length">
            {nights > 0 ? (
              <span className="text-[15px] leading-snug">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {nights} night{nights === 1 ? "" : "s"}
                </span>
                <span className="px-1.5 text-slate-300 dark:text-slate-600">·</span>
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {pax} guest{pax === 1 ? "" : "s"}
                </span>
              </span>
            ) : (
              <SummaryPill>—</SummaryPill>
            )}
          </SummaryLine>
          <SummaryLine label="Room rate">
            {agentSelected && quote?.ok ? (
              <div>
                <span className="text-base font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(quote.total)}
                </span>
                {segmentLabel ? (
                  <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-400">
                    {segmentLabel}
                  </p>
                ) : null}
              </div>
            ) : agentSelected && quote && !quote.ok ? (
              <SummaryPill>Unavailable</SummaryPill>
            ) : (
              <SummaryPill>Select agent</SummaryPill>
            )}
          </SummaryLine>
      </div>

      {agentSelected && quote && !quote.ok ? (
        <p className="mx-4 mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs leading-snug text-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
          {quote.message}
        </p>
      ) : null}

      {selectedAddOns.length > 0 ? (
        <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5" />
              Add-ons
            </p>
            <ul className="space-y-2">
              {selectedAddOns.map((a) => {
                const q = addOnQty[a.id] ?? 0;
                return (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-2 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <span className="truncate">
                      {a.name}
                      <span className="text-slate-400"> ×{q}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatCurrency(a.price * q)}
                    </span>
                  </li>
                );
              })}
            </ul>
        </div>
      ) : null}

      <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-700 dark:bg-slate-950/80">
        {addOnSubtotal > 0 ? (
          <SummaryLine label="Extras" compact>
            <span className="text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
              {formatCurrency(addOnSubtotal)}
            </span>
          </SummaryLine>
        ) : null}
        <div
          className={`flex items-end justify-between gap-2 ${
            addOnSubtotal > 0 ? "mt-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700" : ""
          }`}
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Estimated total
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Demo · taxes not included</p>
          </div>
          <p className="text-2xl font-bold tabular-nums tracking-tight text-indigo-600 dark:text-indigo-400">
            {grandTotal > 0 ? formatCurrency(grandTotal) : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}

function formatSummaryDate(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SummaryPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-400">
      {children}
    </span>
  );
}

function SummaryLine({
  label,
  children,
  compact = false,
}: {
  label: string;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${compact ? "py-0" : "py-2.5"}`}
    >
      <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </span>
      <div className="min-w-0 text-right leading-snug">{children}</div>
    </div>
  );
}

function FormAlerts({ error, success }: { error: string | null; success: string | null }) {
  if (!error && !success) return null;
  return (
    <div className="space-y-2">
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {success}
        </p>
      ) : null}
    </div>
  );
}

function PaxStepper({
  value,
  max,
  onDecrement,
  onIncrement,
  onChange,
}: {
  value: number;
  max: number;
  onDecrement: () => void;
  onIncrement: () => void;
  onChange: (n: number) => void;
}) {
  const atMin = value <= 1;
  const atMax = value >= max;

  const stepperShell = `flex ${CONTROL_H} shrink-0 items-center justify-center border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900`;

  return (
    <div
      className={`flex ${CONTROL_H} w-full overflow-hidden rounded-lg border border-slate-200 shadow-sm dark:border-slate-600`}
    >
        <button
          type="button"
          disabled={atMin}
          onClick={onDecrement}
          className={`${stepperShell} w-9 border-r`}
          aria-label="Fewer guests"
        >
          <Minus className="h-4 w-4" />
        </button>
        <input
          type="number"
          min={1}
          max={max}
          required
          aria-label="Number of guests"
          className={`min-w-0 flex-1 border-0 bg-white px-1 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none dark:bg-slate-950 dark:text-slate-100 ${CONTROL_H}`}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isFinite(n)) return;
            onChange(Math.min(max, Math.max(1, n)));
          }}
        />
        <button
          type="button"
          disabled={atMax}
          onClick={onIncrement}
          className={`${stepperShell} w-9 border-l`}
          aria-label="More guests"
        >
          <Plus className="h-4 w-4" />
        </button>
    </div>
  );
}

export type NewBookingStatus = "provisional" | "confirmed" | "complementary";

const ADDON_CHARGE_LABELS: Record<AddOnChargeType, string> = {
  per_stay: "per stay",
  per_night: "per night",
  per_person: "per person",
};

export function addOnLinesFromQty(map: Record<string, number>) {
  return Object.entries(map)
    .filter(([, qty]) => qty > 0)
    .map(([addOnId, quantity]) => ({ addOnId, quantity }));
}

function TravelAgentSearchPicker({
  travelAgentId,
  agents,
  getMarketSegmentLabel,
  onChange,
}: {
  travelAgentId: string;
  agents: TravelAgent[];
  getMarketSegmentLabel: (segmentId: string) => string;
  onChange: (agentId: string) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => agents.find((a) => a.id === travelAgentId),
    [agents, travelAgentId],
  );

  const filtered = useMemo(() => {
    return agents.filter((agent) => {
      const segmentLabel = agent.marketSegmentId
        ? getMarketSegmentLabel(agent.marketSegmentId)
        : "";
      return matchesSearch(
        query,
        agent.agencyName,
        agent.contactName,
        segmentLabel,
        agent.marketSegmentId,
      );
    });
  }, [agents, query, getMarketSegmentLabel]);

  useEffect(() => {
    function onDocPointer(ev: MouseEvent) {
      if (!rootRef.current?.contains(ev.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocPointer);
    return () => document.removeEventListener("mousedown", onDocPointer);
  }, []);

  function pickWalkIn() {
    onChange("");
    setQuery("");
    setOpen(false);
  }

  function pickAgent(id: string) {
    onChange(id);
    setQuery("");
    setOpen(false);
  }

  const walkInSelected = !travelAgentId;

  return (
    <div ref={rootRef} className="space-y-2">
      {selected ? (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2.5 py-2 dark:border-indigo-500/35 dark:bg-indigo-950/30">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {selected.agencyName}
              {selected.contactName ? (
                <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  {" "}
                  · {selected.contactName}
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Segment:{" "}
              {selected.marketSegmentId
                ? getMarketSegmentLabel(selected.marketSegmentId)
                : "Not set"}
            </p>
          </div>
          <button
            type="button"
            onClick={pickWalkIn}
            className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-white/80 hover:text-slate-800 dark:hover:bg-slate-900"
            aria-label="Clear travel agent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : walkInSelected && !open && !query ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">Direct / walk-in</p>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search by name, code, or segment…"
          className={`${compactInputClass} pl-8 pr-8`}
          aria-expanded={open}
          aria-autocomplete="list"
          role="combobox"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={open ? "Close agent list" : "Open agent list"}
        >
          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
        </button>

        {open ? (
          <ul
            className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            role="listbox"
          >
            <li>
              <button
                type="button"
                className={`flex w-full flex-col items-start px-3 py-2.5 text-left text-sm transition hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                  walkInSelected ? "bg-indigo-50/80 dark:bg-indigo-950/50" : ""
                }`}
                onClick={pickWalkIn}
              >
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  Direct / walk-in
                </span>
                <span className="text-xs text-slate-500">No tour operator</span>
              </button>
            </li>
            {filtered.length === 0 ? (
              <li className="px-3 py-2.5 text-sm text-slate-500">No agents match your search.</li>
            ) : (
              filtered.map((agent) => {
                const segmentLabel = agent.marketSegmentId
                  ? getMarketSegmentLabel(agent.marketSegmentId)
                  : "";
                const isSelected = agent.id === travelAgentId;
                return (
                  <li key={agent.id}>
                    <button
                      type="button"
                      className={`flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left text-sm transition hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                        isSelected ? "bg-indigo-50/80 dark:bg-indigo-950/50" : ""
                      }`}
                      onClick={() => pickAgent(agent.id)}
                    >
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {agent.agencyName}
                        {agent.contactName ? (
                          <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {" "}
                            · {agent.contactName}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {segmentLabel
                          ? `Segment: ${segmentLabel}`
                          : "Segment: not set"}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function BookingAddOnPicker({
  addOns,
  quantities,
  onQuantityChange,
  disabled,
  showSubtotal = true,
  compact = false,
}: {
  addOns: AddOn[];
  quantities: Record<string, number>;
  onQuantityChange: (addOnId: string, quantity: number) => void;
  disabled?: boolean;
  showSubtotal?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocPointer(ev: MouseEvent) {
      if (!rootRef.current?.contains(ev.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocPointer);
    return () => document.removeEventListener("mousedown", onDocPointer);
  }, [open]);

  const selectedItems = useMemo(
    () => addOns.filter((a) => (quantities[a.id] ?? 0) > 0),
    [addOns, quantities],
  );

  const dropdownOptions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return addOns.filter((a) => {
      if ((quantities[a.id] ?? 0) > 0) return false;
      if (!needle) return true;
      return (
        a.name.toLowerCase().includes(needle) ||
        a.description.toLowerCase().includes(needle)
      );
    });
  }, [addOns, quantities, query]);

  const selectedTotal = selectedItems.reduce(
    (sum, a) => sum + a.price * (quantities[a.id] ?? 0),
    0,
  );

  if (addOns.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-white/60 px-3 py-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-400">
        No active add-ons in catalog. Create them under Admin → Add-ons.
      </p>
    );
  }

  function pickAddOn(id: string) {
    onQuantityChange(id, 1);
    setQuery("");
    setOpen(false);
  }

  const searchInputClass = compact
    ? `${compactInputClass} pl-8 pr-8`
    : `${modalInputClass} mt-0 pl-9 pr-9`;

  return (
    <div ref={rootRef} className={compact ? "space-y-2" : "space-y-3"}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          disabled={disabled}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search and select add-ons…"
          className={searchInputClass}
          aria-expanded={open}
          aria-autocomplete="list"
          role="combobox"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={open ? "Close add-on list" : "Open add-on list"}
        >
          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
        </button>

        {open && !disabled ? (
          <ul
            className={`absolute z-30 mt-1 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900 ${
              compact ? "max-h-36" : "max-h-52"
            }`}
            role="listbox"
          >
            {dropdownOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-sm text-slate-500">
                {selectedItems.length === addOns.length
                  ? "All add-ons are already on this booking."
                  : "No add-ons match your search."}
              </li>
            ) : (
              dropdownOptions.map((addon) => (
                <li key={addon.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left text-sm transition hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                    onClick={() => pickAddOn(addon.id)}
                  >
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {addon.name}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatCurrency(addon.price)} {ADDON_CHARGE_LABELS[addon.chargeType]}
                      {addon.description ? ` · ${addon.description}` : ""}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>

      {selectedItems.length > 0 ? (
        <ul className="space-y-2">
          {selectedItems.map((addon) => {
            const qty = quantities[addon.id] ?? 1;
            return (
              <li
                key={addon.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2 dark:border-indigo-500/40 dark:bg-indigo-950/25"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {addon.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatCurrency(addon.price)} {ADDON_CHARGE_LABELS[addon.chargeType]}
                  </p>
                </div>
                <AddOnQtyStepper
                  value={qty}
                  max={99}
                  disabled={disabled}
                  onChange={(n) => onQuantityChange(addon.id, n)}
                />
                <span className="text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(addon.price * qty)}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onQuantityChange(addon.id, 0)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white/80 hover:text-red-600 dark:hover:bg-slate-900"
                  aria-label={`Remove ${addon.name}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Search above to attach breakfast, transfers, spa, and other extras.
        </p>
      )}

      {showSubtotal && selectedTotal > 0 ? (
        <p className="text-right text-sm font-medium text-slate-700 dark:text-slate-200">
          Add-ons subtotal:{" "}
          <span className="text-indigo-600 dark:text-indigo-400">
            {formatCurrency(selectedTotal)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

function AddOnQtyStepper({
  value,
  max,
  disabled,
  onChange,
}: {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (n: number) => void;
}) {
  const shell =
    "flex h-8 w-8 items-center justify-center border-slate-200 bg-white text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200";
  return (
    <div className="flex h-8 overflow-hidden rounded-lg border border-slate-200 shadow-sm dark:border-slate-600">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className={`${shell} border-r`}
        aria-label="Decrease quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="flex h-8 min-w-[2rem] items-center justify-center px-1 text-sm font-semibold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={`${shell} border-l`}
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const NATIONALITY_SUGGESTIONS = [
  "Indian",
  "American",
  "British",
  "Australian",
  "Canadian",
  "German",
  "French",
  "Japanese",
  "Chinese",
  "Singaporean",
  "UAE",
  "Saudi Arabian",
  "Thai",
  "Malaysian",
  "Other",
] as const;

function StatusToggle({
  value,
  onChange,
}: {
  value: NewBookingStatus;
  onChange: (v: NewBookingStatus) => void;
}) {
  return (
    <div
      className={`grid ${CONTROL_H} w-full grid-cols-3 gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm dark:border-slate-600 dark:bg-slate-950`}
      role="group"
      aria-label="Booking status"
    >
      <StatusOption
        active={value === "provisional"}
        tone="provisional"
        onClick={() => onChange("provisional")}
      >
        Provisional
      </StatusOption>
      <StatusOption
        active={value === "confirmed"}
        tone="confirmed"
        onClick={() => onChange("confirmed")}
      >
        Confirmed
      </StatusOption>
      <StatusOption
        active={value === "complementary"}
        tone="complementary"
        onClick={() => onChange("complementary")}
      >
        Complementary
      </StatusOption>
    </div>
  );
}

function StatusOption({
  active,
  tone,
  onClick,
  children,
}: {
  active: boolean;
  tone: NewBookingStatus;
  onClick: () => void;
  children: ReactNode;
}) {
  const activeClass =
    tone === "provisional"
      ? "bg-amber-100 text-amber-950 shadow-sm dark:bg-amber-950/60 dark:text-amber-100"
      : tone === "complementary"
        ? "bg-yellow-100 text-yellow-950 shadow-sm dark:bg-yellow-950/60 dark:text-yellow-100"
        : "bg-emerald-100 text-emerald-950 shadow-sm dark:bg-emerald-950/60 dark:text-emerald-100";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full min-h-0 items-center justify-center rounded-md px-0.5 text-[11px] font-medium leading-tight transition sm:text-xs ${
        active ? activeClass : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900"
      }`}
    >
      {children}
    </button>
  );
}