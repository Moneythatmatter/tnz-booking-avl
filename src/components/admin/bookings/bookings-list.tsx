"use client";

import {
  BOOKING_FILTER_TABS,
  bookingAddOnChargeLines,
  bookingOutstanding,
  countActiveAdvancedFilters,
  countForFilter,
  EMPTY_BOOKINGS_ADVANCED_FILTERS,
  matchesAdvancedFilters,
  matchesBookingFilter,
  type BookingAddOnChargeLine,
  type BookingFilterId,
  type BookingsAdvancedFilters,
} from "@/components/admin/bookings/booking-filters";
import { BookingsFiltersModal } from "@/components/admin/bookings/bookings-filters-modal";
import { BookingsPageHeader } from "@/components/admin/bookings/bookings-page-header";
import { BookingsSummaryCards } from "@/components/admin/bookings/bookings-summary-cards";
import { useDemoStore } from "@/components/providers/demo-store";
import { BookingStatusBadge } from "@/components/ui/badge";
import { FloatingModal } from "@/components/ui/floating-modal";
import { toYmd } from "@/lib/availability-dates";
import { formatCurrency, formatDate } from "@/lib/format";
import { revenueForBooking, type ReportContext } from "@/lib/reports";
import type { Booking } from "@/lib/types";
import { LogIn, LogOut, MoreHorizontal, Search, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

const AVATAR_PALETTES = [
  { bg: "bg-emerald-800", text: "text-white" },
  { bg: "bg-slate-800", text: "text-white" },
  { bg: "bg-violet-800", text: "text-white" },
  { bg: "bg-amber-800", text: "text-white" },
  { bg: "bg-sky-800", text: "text-white" },
] as const;

function guestInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function avatarPalette(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i) * (i + 1)) % 997;
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

function guestRefId(booking: Booking): string {
  const n = booking.id.replace(/\D/g, "");
  return `G-${n || "0"}`;
}

function bookingCode(booking: Booking): string {
  const n = booking.id.replace(/^bk-/i, "").toUpperCase();
  return `BK-${n}`;
}

function bookingSourceLabel(
  travelAgentId: string | undefined,
  getTravelAgentLabel: (id?: string) => string,
) {
  if (!travelAgentId) return "Walk-in";
  const label = getTravelAgentLabel(travelAgentId);
  const short = label.split(/[·|/]/)[0]?.trim() ?? label;
  return short.length > 20 ? `${short.slice(0, 18)}…` : short;
}

function exportBookingsCsv(
  rows: Booking[],
  getRoomNumber: (id: string) => string,
  balanceFor: (b: Booking) => number,
) {
  const header = [
    "Booking ID",
    "Guest",
    "Email",
    "Room",
    "Check-in",
    "Check-out",
    "Status",
    "Balance",
    "Created",
  ];
  const lines = rows.map((b) =>
    [
      b.id,
      b.guestName,
      b.guestEmail,
      getRoomNumber(b.roomId),
      b.checkIn,
      b.checkOut,
      b.status,
      String(balanceFor(b)),
      b.createdAt,
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bookings-${toYmd(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function BookingsList() {
  const {
    bookings,
    rooms,
    categories,
    travelAgents,
    segmentRates,
    marketSegments,
    addOns,
    getRoomNumber,
    getCategoryName,
    getTravelAgentLabel,
    getMarketSegmentLabel,
    getAddOnName,
    checkoutBooking,
    confirmBooking,
    cancelBooking,
  } = useDemoStore();

  const [todayYmd, setTodayYmd] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingFilterId>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(() => new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<BookingsAdvancedFilters>(
    EMPTY_BOOKINGS_ADVANCED_FILTERS,
  );

  const activeAdvancedCount = countActiveAdvancedFilters(advancedFilters);

  useEffect(() => {
    setTodayYmd(toYmd(new Date()));
  }, []);

  const reportCtx: ReportContext = useMemo(
    () => ({ rooms, bookings, categories, travelAgents, marketSegments, segmentRates }),
    [rooms, bookings, categories, travelAgents, marketSegments, segmentRates],
  );

  const balanceFor = useCallback(
    (b: Booking) => bookingOutstanding(b, reportCtx, addOns),
    [reportCtx, addOns],
  );

  const sortedBookings = useMemo(
    () => [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [bookings],
  );

  const searchFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedBookings;
    return sortedBookings.filter((b) => {
      const roomNum = getRoomNumber(b.roomId).toLowerCase();
      return (
        b.guestName.toLowerCase().includes(q) ||
        b.guestEmail.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        roomNum.includes(q) ||
        bookingCode(b).toLowerCase().includes(q)
      );
    });
  }, [sortedBookings, search, getRoomNumber]);

  const filtered = useMemo(() => {
    if (!todayYmd) return searchFiltered;
    return searchFiltered.filter((b) => {
      if (!matchesBookingFilter(b, statusFilter, todayYmd, reportCtx, addOns)) {
        return false;
      }
      return matchesAdvancedFilters(b, advancedFilters, rooms, reportCtx, addOns);
    });
  }, [
    searchFiltered,
    statusFilter,
    todayYmd,
    reportCtx,
    addOns,
    advancedFilters,
    rooms,
  ]);

  const summary = useMemo(() => {
    if (!todayYmd) {
      return { total: bookings.length, arriving: 0, inHouse: 0, outstanding: 0 };
    }
    return {
      total: bookings.length,
      arriving: countForFilter(bookings, "arriving-today", todayYmd, reportCtx, addOns),
      inHouse: countForFilter(bookings, "in-house", todayYmd, reportCtx, addOns),
      outstanding: countForFilter(bookings, "outstanding", todayYmd, reportCtx, addOns),
    };
  }, [bookings, todayYmd, reportCtx, addOns]);

  const selected = useMemo(
    () => bookings.find((b) => b.id === selectedId) ?? null,
    [bookings, selectedId],
  );

  const selectedRoom = useMemo(
    () => (selected ? rooms.find((r) => r.id === selected.roomId) : undefined),
    [rooms, selected],
  );

  const selectedAddOns = useMemo(() => {
    if (!selected) return [];
    return bookingAddOnChargeLines(selected, addOns);
  }, [addOns, selected]);

  const closeDetail = useCallback(() => setSelectedId(null), []);

  useEffect(() => {
    if (!selectedId) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeDetail();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, closeDetail]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((b) => selectedRowIds.has(b.id));

  function toggleSelectAll() {
    setSelectedRowIds((prev) => {
      if (allVisibleSelected) return new Set();
      return new Set(filtered.map((b) => b.id));
    });
  }

  function toggleRow(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runCheckout(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    const result = await checkoutBooking(id);
    if (!result.ok) window.alert(result.error);
  }

  async function runConfirm(id: string) {
    const result = await confirmBooking(id);
    if (!result.ok) window.alert(result.error);
    else closeDetail();
  }

  async function runCancel(id: string) {
    const result = await cancelBooking(id);
    if (!result.ok) window.alert(result.error);
    else closeDetail();
  }

  const canCheckout = (b: Booking) =>
    b.status === "provisional" ||
    b.status === "complementary" ||
    b.status === "confirmed" ||
    b.status === "checked-in";

  function handleExport() {
    const rows =
      selectedRowIds.size > 0
        ? filtered.filter((b) => selectedRowIds.has(b.id))
        : filtered;
    exportBookingsCsv(rows, getRoomNumber, balanceFor);
  }

  return (
    <>
      <BookingsPageHeader
        shownCount={filtered.length}
        totalCount={bookings.length}
        onExport={handleExport}
      />

      <main className="flex-1 bg-[#f4f6f8] px-4 pb-8 pt-2 dark:bg-slate-950 sm:px-6 sm:pb-10 lg:px-8">
        <div className="mx-auto max-w-[1440px] space-y-3">
        <BookingsSummaryCards
          total={summary.total}
          arrivingToday={summary.arriving}
          inHouse={summary.inHouse}
          outstanding={summary.outstanding}
        />

        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-row items-center gap-2 p-3 sm:gap-2.5 sm:p-4">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guest, booking ID, phone, or room…"
                className="h-10 w-full rounded-lg border border-slate-200/90 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-xs placeholder:text-slate-400 focus:border-emerald-600/50 focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-label="Filters"
              title="Filters"
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <SlidersHorizontal
                className="h-[1.125rem] w-[1.125rem] shrink-0 text-slate-600 dark:text-slate-300"
                strokeWidth={2}
                aria-hidden
              />
              {activeAdvancedCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#0a5c44] px-1 text-[10px] font-bold text-white">
                  {activeAdvancedCount}
                </span>
              ) : null}
            </button>
          </div>

          <div className="scrollbar-thin flex gap-2 overflow-x-auto border-t border-slate-100 px-5 pb-3.5 pt-1 dark:border-slate-800">
            {BOOKING_FILTER_TABS.map((tab) => {
              const count = todayYmd
                ? countForFilter(bookings, tab.id, todayYmd, reportCtx, addOns)
                : 0;
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium leading-tight transition ${
                    active
                      ? "border-[#0a5c44] bg-[#0a5c44] text-white shadow-sm"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`min-w-[1.15rem] rounded-md px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-violet-100/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
                <tr>
                  <th className="w-12 px-5 py-4">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                      aria-label="Select all rows"
                    />
                  </th>
                  {["Guest", "Stay", "Created", "Balance", "Status", "Actions"].map((col) => (
                    <th
                      key={col}
                      className={`px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500 ${
                        col === "Actions" || col === "Balance" ? "text-right" : ""
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-14 text-center text-slate-500 dark:text-slate-400"
                    >
                      {bookings.length === 0
                        ? "No bookings yet. Create one from Room availability."
                        : "No bookings match your search or filter."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((booking) => {
                    const room = rooms.find((r) => r.id === booking.roomId);
                    const category = room ? getCategoryName(room.categoryId) : "—";
                    const palette = avatarPalette(booking.guestName);
                    const balance = balanceFor(booking);
                    const source = bookingSourceLabel(
                      booking.travelAgentId,
                      getTravelAgentLabel,
                    );
                    const metaParts = [
                      bookingCode(booking),
                      guestRefId(booking),
                      booking.guestEmail || null,
                      source,
                    ].filter(Boolean);

                    return (
                      <tr
                        key={booking.id}
                        onClick={() => setSelectedId(booking.id)}
                        className="cursor-pointer transition hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedRowIds.has(booking.id)}
                            onChange={() => {}}
                            onClick={(e) => toggleRow(booking.id, e)}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                            aria-label={`Select ${booking.guestName}`}
                          />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3.5">
                            <span
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${palette.bg} ${palette.text}`}
                            >
                              {guestInitials(booking.guestName)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                                {booking.guestName}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                {metaParts.join(" · ")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            Room {getRoomNumber(booking.roomId)}
                            <span className="font-normal text-slate-500"> · {category}</span>
                          </p>
                          <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {booking.checkIn} — {booking.checkOut}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                          {formatDate(booking.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-right text-[15px] font-semibold tabular-nums">
                          <span
                            className={
                              balance === 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-900 dark:text-slate-100"
                            }
                          >
                            {formatCurrency(balance)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <BookingStatusBadge status={booking.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-0.5">
                            {booking.status === "provisional" ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  runConfirm(booking.id);
                                }}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                aria-label="Confirm"
                                title="Confirm"
                              >
                                <LogIn className="h-4 w-4" strokeWidth={2} />
                              </button>
                            ) : null}
                            {booking.status === "checked-in" && canCheckout(booking) ? (
                              <button
                                type="button"
                                onClick={(e) => runCheckout(booking.id, e)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-600 transition hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
                                aria-label="Check out"
                                title="Check out"
                              >
                                <LogOut className="h-4 w-4" strokeWidth={2} />
                              </button>
                            ) : null}
                            {(booking.status === "confirmed" || booking.status === "complementary") &&
                            canCheckout(booking) ? (
                              <button
                                type="button"
                                onClick={(e) => runCheckout(booking.id, e)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                aria-label="Check out"
                                title="Check out"
                              >
                                <LogOut className="h-4 w-4" strokeWidth={2} />
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(booking.id);
                              }}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              aria-label="View details"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
        </div>
      </main>

      <BookingsFiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        categories={categories}
        rooms={rooms}
        travelAgents={travelAgents}
        initial={advancedFilters}
        onApply={setAdvancedFilters}
      />

      <FloatingModal
        open={!!selected}
        onClose={closeDetail}
        size="wide"
        title={selected ? selected.guestName : "Booking"}
        description={
          selected
            ? `${bookingCode(selected)} · Room ${getRoomNumber(selected.roomId)}`
            : undefined
        }
        footer={
          selected ? (
            <>
              <button type="button" onClick={closeDetail} className="btn-secondary h-10 px-4">
                Close
              </button>
              {selected.status === "provisional" ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary h-10"
                    onClick={() => runCancel(selected.id)}
                  >
                    Cancel booking
                  </button>
                  <button
                    type="button"
                    className="btn-primary h-10"
                    onClick={() => runConfirm(selected.id)}
                  >
                    Confirm
                  </button>
                </>
              ) : null}
              {selected.status === "confirmed" || selected.status === "checked-in" ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary h-10"
                    onClick={() => runCancel(selected.id)}
                  >
                    Cancel booking
                  </button>
                  <button
                    type="button"
                    className="btn-primary h-10"
                    onClick={() => runCheckout(selected.id)}
                  >
                    Check out
                  </button>
                </>
              ) : null}
              {selected.status === "complementary" ? (
                <button
                  type="button"
                  className="btn-primary h-10"
                  onClick={() => runCheckout(selected.id)}
                >
                  Check out
                </button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected && selectedRoom ? (
          <BookingDetailBody
            booking={selected}
            categoryName={getCategoryName(selectedRoom.categoryId)}
            roomNumber={getRoomNumber(selected.roomId)}
            travelAgentLabel={getTravelAgentLabel(selected.travelAgentId)}
            segmentLabel={
              selected.travelAgentId
                ? (() => {
                    const agent = travelAgents.find((a) => a.id === selected.travelAgentId);
                    return agent
                      ? getMarketSegmentLabel(agent.marketSegmentId)
                      : undefined;
                  })()
                : undefined
            }
            balance={balanceFor(selected)}
            roomRevenue={revenueForBooking(selected, reportCtx)}
            addOnRows={selectedAddOns}
            getAddOnName={getAddOnName}
          />
        ) : null}
      </FloatingModal>
    </>
  );
}

function BookingDetailBody({
  booking,
  roomNumber,
  categoryName,
  travelAgentLabel,
  segmentLabel,
  balance,
  roomRevenue,
  addOnRows,
  getAddOnName,
}: {
  booking: Booking;
  roomNumber: string;
  categoryName: string;
  travelAgentLabel: string;
  segmentLabel?: string;
  balance: number;
  roomRevenue: number;
  addOnRows: BookingAddOnChargeLine[];
  getAddOnName: (id: string) => string;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <BookingStatusBadge status={booking.status} />
        <span className="text-sm text-slate-500">Created {formatDate(booking.createdAt)}</span>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <DetailCard title="Guest">
          <DetailRow label="Name" value={booking.guestName} />
          <DetailRow label="Email" value={booking.guestEmail || "—"} />
          <DetailRow label="Nationality" value={booking.nationality || "—"} />
          <DetailRow label="Pax" value={String(booking.pax ?? 1)} />
        </DetailCard>
        <DetailCard title="Stay">
          <DetailRow label="Room" value={`${roomNumber} · ${categoryName}`} />
          <DetailRow label="Check-in" value={booking.checkIn} />
          <DetailRow label="Check-out" value={booking.checkOut} />
          <DetailRow label="Travel agent" value={travelAgentLabel} />
          {segmentLabel ? <DetailRow label="Segment" value={segmentLabel} /> : null}
        </DetailCard>
      </section>

      {booking.remark?.trim() ? (
        <section className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Remark</p>
          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{booking.remark}</p>
        </section>
      ) : null}

      <section className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-700 dark:bg-slate-900/50">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Charges
          </p>
        </div>
        <dl className="divide-y divide-slate-100 dark:divide-slate-800">
          <ChargeRow label="Room (estimated)" amount={roomRevenue} />
          {addOnRows.map((row) => (
            <ChargeRow
              key={row.key}
              label={`${getAddOnName(row.addOnId)} × ${row.quantity}`}
              amount={row.quantity * row.unitPrice}
              sub={row.serviceDate}
            />
          ))}
          {!addOnRows.length ? (
            <div className="px-4 py-2 text-sm text-slate-500">No add-ons linked</div>
          ) : null}
          <div className="flex items-center justify-between gap-4 bg-slate-50/90 px-4 py-3 font-semibold dark:bg-slate-800/50">
            <dt className="text-slate-900 dark:text-slate-100">Balance</dt>
            <dd className="tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(balance)}
              {booking.status === "complementary" ? (
                <span className="ml-2 text-xs font-normal text-slate-500">(complementary)</span>
              ) : null}
            </dd>
          </div>
        </dl>
      </section>

      <p className="text-xs text-slate-400">
        Booking ID <span className="font-mono">{booking.id}</span>
      </p>
    </div>
  );
}

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/30">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <dl className="space-y-2.5">{children}</dl>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  );
}

function ChargeRow({
  label,
  amount,
  sub,
}: {
  label: string;
  amount: number;
  sub?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
      <div>
        <p className="text-slate-800 dark:text-slate-200">{label}</p>
        {sub ? <p className="text-xs text-slate-400">{sub}</p> : null}
      </div>
      <p className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
        {formatCurrency(amount)}
      </p>
    </div>
  );
}