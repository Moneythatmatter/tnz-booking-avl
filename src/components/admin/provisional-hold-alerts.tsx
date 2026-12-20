"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDemoStore } from "@/components/providers/demo-store";
import { BookingStatusBadge } from "@/components/ui/badge";
import { toYmd } from "@/lib/availability-dates";
import {
  formatProvisionalHoldDeadline,
  listProvisionalHoldOverdueBookings,
  PROVISIONAL_HOLD_DAYS,
  provisionalHoldDaysOverdue,
} from "@/lib/bookings/provisional-hold";
import { formatDate } from "@/lib/format";

export function useProvisionalHoldAlerts() {
  const { bookings } = useDemoStore();
  const [todayYmd, setTodayYmd] = useState<string | null>(null);

  useEffect(() => {
    setTodayYmd(toYmd(new Date()));
  }, []);

  const alerts = useMemo(() => {
    if (!todayYmd) return [];
    return listProvisionalHoldOverdueBookings(bookings, todayYmd);
  }, [bookings, todayYmd]);

  return { todayYmd, alerts, alertCount: alerts.length };
}

/** Compact strip shown across admin when holds are overdue. */
export function AdminProvisionalAlertsBanner() {
  const { alertCount } = useProvisionalHoldAlerts();

  if (alertCount === 0) return null;

  const label =
    alertCount === 1
      ? "1 provisional booking passed the 14-day hold"
      : `${alertCount} provisional bookings passed the 14-day hold`;

  return (
    <div
      role="status"
      className="border-b border-amber-300/80 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 px-4 py-2.5 dark:border-amber-500/30 dark:from-amber-950/80 dark:via-orange-950/50 dark:to-amber-950/80"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-2 text-center sm:justify-between sm:text-left md:px-1">
        <p className="flex items-center gap-2 text-sm font-medium text-amber-950 dark:text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          {label}
        </p>
        <Link
          href="/admin/dashboard#alerts"
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-500"
        >
          Review alerts
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function OverdueDaysLabel({ createdAt, todayYmd }: { createdAt: string; todayYmd: string }) {
  const days = provisionalHoldDaysOverdue(createdAt, todayYmd);
  if (days <= 1) {
    return <span className="font-medium text-rose-700 dark:text-rose-300">Hold ended today</span>;
  }
  return (
    <span className="font-medium text-rose-700 dark:text-rose-300">
      {days} days past hold limit
    </span>
  );
}

export function ProvisionalHoldAlertsPanel() {
  const { todayYmd, alerts, alertCount } = useProvisionalHoldAlerts();
  const { cancelBooking, confirmBooking, getRoomNumber } = useDemoStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const cancelHold = useCallback(
    async (bookingId: string, guestName: string) => {
      if (
        !window.confirm(
          `Cancel provisional booking for ${guestName}? The room will be released on the calendar.`,
        )
      ) {
        return;
      }
      setBusyId(bookingId);
      setMessage(null);
      const result = await cancelBooking(bookingId);
      setBusyId(null);
      if (!result.ok) setMessage(result.error);
    },
    [cancelBooking],
  );

  const confirmHold = useCallback(
    async (bookingId: string, guestName: string) => {
      if (!window.confirm(`Confirm booking for ${guestName}?`)) return;
      setBusyId(bookingId);
      setMessage(null);
      const result = await confirmBooking(bookingId);
      setBusyId(null);
      if (!result.ok) setMessage(result.error);
    },
    [confirmBooking],
  );

  if (!todayYmd) return null;

  return (
    <section
      id="alerts"
      className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        className={`flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5 ${
          alertCount > 0
            ? "border-rose-200/80 bg-rose-50/90 dark:border-rose-500/30 dark:bg-rose-950/40"
            : "border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40"
        }`}
      >
        <div className="flex gap-3">
          {alertCount > 0 ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-md">
              <ShieldAlert className="h-5 w-5" aria-hidden />
            </span>
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
            </span>
          )}
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Alerts</h2>
            <p className="mt-0.5 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              {alertCount > 0
                ? `Provisional bookings held longer than ${PROVISIONAL_HOLD_DAYS} days — confirm or cancel to release rooms.`
                : `No provisional holds are past the ${PROVISIONAL_HOLD_DAYS}-day limit.`}
            </p>
          </div>
        </div>
        {alertCount > 0 ? (
          <span className="inline-flex h-8 items-center self-start rounded-full bg-rose-600 px-3 text-xs font-bold text-white">
            {alertCount} action{alertCount === 1 ? "" : "s"} needed
          </span>
        ) : null}
      </div>

      {message ? (
        <p className="border-b border-rose-100 bg-rose-50 px-5 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {message}
        </p>
      ) : null}

      {alertCount > 0 ? (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {alerts.map((booking) => {
            const busy = busyId === booking.id;
            return (
              <li
                key={booking.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {booking.guestName}
                    </p>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Room {getRoomNumber(booking.roomId)} · {booking.checkIn} → {booking.checkOut}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Created {formatDate(booking.createdAt)} · Hold limit was{" "}
                    {formatProvisionalHoldDeadline(booking.createdAt)} ·{" "}
                    <OverdueDaysLabel createdAt={booking.createdAt} todayYmd={todayYmd} />
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void confirmHold(booking.id, booking.guestName)}
                    className="btn-secondary h-9 px-3 text-sm disabled:opacity-50"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void cancelHold(booking.id, booking.guestName)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-sm font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-950"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel booking
                  </button>
                  <Link
                    href="/admin/bookings"
                    className="btn-secondary inline-flex h-9 items-center px-3 text-sm"
                  >
                    Bookings
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
          New provisional reservations appear here if they are not confirmed or cancelled within{" "}
          {PROVISIONAL_HOLD_DAYS} days.
        </p>
      )}
    </section>
  );
}