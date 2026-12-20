"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BedDouble,
  CalendarCheck,
  CircleCheck,
  DoorOpen,
  IndianRupee,
  LayoutGrid,
  PieChart,
  Plane,
  Tags,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { ProvisionalHoldAlertsPanel } from "@/components/admin/provisional-hold-alerts";
import { PageHeader } from "@/components/admin/page-header";
import { useDemoStore } from "@/components/providers/demo-store";
import { BookingStatusBadge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { addDays, parseYmd, toYmd } from "@/lib/availability-dates";
import { formatDate } from "@/lib/format";
import { buildOccupancyReport } from "@/lib/reports";
import type { Booking } from "@/lib/types";
import type { LucideIcon } from "lucide-react";

const LIVE_BOOKING: Booking["status"][] = [
  "provisional",
  "confirmed",
  "complementary",
  "checked-in",
];

function isLiveBooking(status: Booking["status"]) {
  return LIVE_BOOKING.includes(status);
}

export default function DashboardPage() {
  const {
    rooms,
    bookings,
    activityLogs,
    categories,
    travelAgents,
    marketSegments,
    segmentRates,
    getRoomNumber,
    getTravelAgentLabel,
  } = useDemoStore();

  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    setToday(toYmd(new Date()));
  }, []);

  const available = rooms.filter((r) => r.status === "available").length;
  const occupied = rooms.filter((r) => r.status === "occupied").length;
  const maintenance = rooms.filter((r) => r.status === "maintenance").length;
  const activeBookings = bookings.filter(
    (b) =>
      b.status === "provisional" ||
      b.status === "complementary" ||
      b.status === "confirmed" ||
      b.status === "checked-in",
  ).length;
  const occupancy =
    rooms.length > 0 ? Math.round((occupied / rooms.length) * 100) : 0;

  const activeAgents = travelAgents.filter((a) => a.active).length;
  const activeSegments = marketSegments.filter((s) => s.active).length;

  const arrivalsToday = useMemo(() => {
    if (!today) return [];
    return bookings.filter((b) => b.checkIn === today && isLiveBooking(b.status));
  }, [bookings, today]);

  const departuresToday = useMemo(() => {
    if (!today) return [];
    return bookings.filter(
      (b) =>
        b.checkOut === today &&
        (b.status === "checked-in" || b.status === "confirmed" || b.status === "complementary"),
    );
  }, [bookings, today]);

  const bookingMix = useMemo(() => {
    const counts = {
      provisional: 0,
      confirmed: 0,
      complementary: 0,
      "checked-in": 0,
    };
    for (const b of bookings) {
      if (b.status in counts) counts[b.status as keyof typeof counts] += 1;
    }
    return counts;
  }, [bookings]);

  const categorySnapshot = useMemo(() => {
    return categories.map((cat) => {
      const inCat = rooms.filter((r) => r.categoryId === cat.id);
      return {
        id: cat.id,
        name: cat.name,
        total: inCat.length,
        available: inCat.filter((r) => r.status === "available").length,
        occupied: inCat.filter((r) => r.status === "occupied").length,
        maintenance: inCat.filter((r) => r.status === "maintenance").length,
      };
    });
  }, [categories, rooms]);

  const upcomingStays = useMemo(() => {
    if (!today) return [];
    const horizon = toYmd(addDays(parseYmd(today), 14));
    return bookings
      .filter((b) => isLiveBooking(b.status) && b.checkIn >= today && b.checkIn <= horizon)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .slice(0, 6);
  }, [bookings, today]);

  const reportCtx = useMemo(
    () => ({
      rooms,
      bookings,
      categories,
      travelAgents,
      marketSegments,
      segmentRates,
    }),
    [rooms, bookings, categories, travelAgents, marketSegments, segmentRates],
  );

  const outlookDays = useMemo(() => {
    if (!today) return [];
    const to = toYmd(addDays(parseYmd(today), 13));
    return buildOccupancyReport(reportCtx, today, to, "day").rows;
  }, [reportCtx, today]);

  const outlookAvg = useMemo(() => {
    if (outlookDays.length === 0) return 0;
    const sum = outlookDays.reduce((s, d) => s + d.occupancyPct, 0);
    return Math.round(sum / outlookDays.length);
  }, [outlookDays]);

  const navTiles: {
    href: string;
    label: string;
    icon: LucideIcon;
    accent: string;
  }[] = [
    {
      href: "/admin/availability",
      label: "Availability",
      icon: LayoutGrid,
      accent: "from-cyan-500 to-blue-600",
    },
    {
      href: "/admin/bookings",
      label: "Bookings",
      icon: CalendarCheck,
      accent: "from-indigo-500 to-violet-600",
    },
    {
      href: "/admin/reports",
      label: "Reports",
      icon: BarChart3,
      accent: "from-violet-500 to-purple-600",
    },
    {
      href: "/admin/prices",
      label: "Pricing",
      icon: IndianRupee,
      accent: "from-emerald-500 to-teal-600",
    },
    {
      href: "/admin/travel-agents",
      label: "Agents",
      icon: Plane,
      accent: "from-sky-500 to-cyan-600",
    },
    {
      href: "/admin/market-segments",
      label: "Segments",
      icon: Tags,
      accent: "from-amber-500 to-orange-600",
    },
    {
      href: "/admin/rooms",
      label: "Rooms",
      icon: BedDouble,
      accent: "from-slate-600 to-slate-800",
    },
    {
      href: "/admin/activity-log",
      label: "Activity",
      icon: Activity,
      accent: "from-rose-500 to-pink-600",
    },
  ];

  if (!today) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description="Your property at a glance — occupancy, bookings, and latest updates."
          hideDescriptionOnMobile
        />
        <main className="admin-main">
          <p className="text-sm text-slate-500 dark:text-slate-400">Preparing dashboard…</p>
        </main>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your property at a glance — occupancy, bookings, and latest updates."
        hideDescriptionOnMobile
        action={
          <Link
            href="/admin/availability"
            className="btn-primary btn-header"
          >
            New booking
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <main className="admin-main space-y-5 sm:space-y-8">
        <ProvisionalHoldAlertsPanel />

        <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-indigo-600 via-indigo-700 to-cyan-700 p-4 text-white shadow-xl shadow-indigo-500/20 sm:rounded-3xl sm:p-6 lg:p-8 dark:border-indigo-500/30">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium text-indigo-100 sm:text-sm">
                <TrendingUp className="h-4 w-4 shrink-0" />
                Occupancy rate
              </p>
              <p className="mt-1.5 text-4xl font-semibold tracking-tight sm:mt-2 sm:text-5xl">
                {occupancy}%
              </p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-indigo-100/90 sm:text-sm">
                {occupied} of {rooms.length} rooms occupied · {available} ready for check-in
              </p>
            </div>
            <HeroStats
              available={available}
              activeBookings={activeBookings}
              categories={categories.length}
            />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {(
            [
              { label: "Total rooms", value: rooms.length, icon: BedDouble, tone: "indigo" as const },
              { label: "Available", value: available, icon: CircleCheck, tone: "emerald" as const },
              { label: "Occupied", value: occupied, icon: DoorOpen, tone: "amber" as const },
              { label: "Maint.", value: maintenance, icon: Wrench, tone: "slate" as const },
              {
                label: "Active",
                value: activeBookings,
                icon: CalendarCheck,
                tone: "cyan" as const,
                hideOnMobile: true as const,
              },
            ] as const
          ).map((stat) => (
            <div
              key={stat.label}
              className={`min-w-0 ${"hideOnMobile" in stat && stat.hideOnMobile ? "stat-only-sm" : ""}`}
            >
              <StatCard
                compact
                label={stat.label}
                value={stat.value}
                icon={stat.icon}
                tone={stat.tone}
              />
            </div>
          ))}
        </div>

        <section className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          <Panel
            className="flex min-h-0 min-w-0 flex-col lg:col-span-2 lg:min-h-[26rem]"
            bodyClassName="flex min-h-0 min-w-0 flex-1 flex-col"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  14-day occupancy outlook
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Daily sold vs inventory · avg {outlookAvg}%
                </p>
              </div>
              <RoomStatusRing
                available={available}
                occupied={occupied}
                maintenance={maintenance}
              />
            </div>
            <OccupancyBarChart rows={outlookDays} todayYmd={today} className="flex-1" />
            <Link
              href="/admin/reports"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <PieChart className="h-4 w-4" />
              Full forecast & revenue →
            </Link>
          </Panel>

          <Panel title="Quick nav">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
              {navTiles.map((tile) => (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className="group flex flex-col items-center gap-2 rounded-xl border border-slate-200/70 bg-slate-50/60 px-2 py-3 text-center transition hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-950/30"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tile.accent} text-white shadow-md transition group-hover:scale-105`}
                  >
                    <tile.icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {tile.label}
                  </span>
                </Link>
              ))}
            </div>
            <p className="mt-4 rounded-xl bg-indigo-50/80 px-3 py-2.5 text-xs leading-relaxed text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
              <span className="font-semibold">Today:</span> {arrivalsToday.length} check-in
              {arrivalsToday.length === 1 ? "" : "s"} · {departuresToday.length} check-out
              {departuresToday.length === 1 ? "" : "s"} · {activeAgents} agent
              {activeAgents === 1 ? "" : "s"} · {activeSegments} segment
              {activeSegments === 1 ? "" : "s"}
            </p>
          </Panel>
        </section>

        <section>
          <Panel title="Recent activity">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {activityLogs.length === 0 ? (
                <li className="py-6 text-center text-sm text-slate-500">No activity yet.</li>
              ) : (
                activityLogs.slice(0, 6).map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-col gap-1 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {log.action}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{log.detail}</p>
                    </div>
                    <time className="shrink-0 text-xs text-slate-400">
                      {formatDate(log.createdAt)}
                    </time>
                  </li>
                ))
              )}
            </ul>
            <Link
              href="/admin/activity-log"
              className="mt-4 inline-flex text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View full log →
            </Link>
          </Panel>
        </section>

        <section className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          <Panel title="Today&apos;s movements">
            <ul className="space-y-3">
              {arrivalsToday.length === 0 && departuresToday.length === 0 ? (
                <li className="py-4 text-center text-sm text-slate-500">No arrivals or departures today.</li>
              ) : null}
              {arrivalsToday.map((b) => (
                <MovementRow
                  key={`in-${b.id}`}
                  type="arrival"
                  guest={b.guestName}
                  room={getRoomNumber(b.roomId)}
                  meta={`${b.checkIn} → ${b.checkOut}`}
                  status={b.status}
                />
              ))}
              {departuresToday.map((b) => (
                <MovementRow
                  key={`out-${b.id}`}
                  type="departure"
                  guest={b.guestName}
                  room={getRoomNumber(b.roomId)}
                  meta={getTravelAgentLabel(b.travelAgentId)}
                  status={b.status}
                />
              ))}
            </ul>
            <Link
              href="/admin/reports"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <BarChart3 className="h-4 w-4" />
              Open arrivals report →
            </Link>
          </Panel>

          <Panel title="Rooms by category">
            <ul className="space-y-4">
              {categorySnapshot.map((row) => (
                <li key={row.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
                    <span className="text-xs tabular-nums text-slate-500">{row.total} rooms</span>
                  </div>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    {row.total > 0 ? (
                      <>
                        <span
                          className="bg-emerald-500"
                          style={{ width: `${(row.available / row.total) * 100}%` }}
                          title={`${row.available} available`}
                        />
                        <span
                          className="bg-amber-500"
                          style={{ width: `${(row.occupied / row.total) * 100}%` }}
                          title={`${row.occupied} occupied`}
                        />
                        <span
                          className="bg-slate-400"
                          style={{ width: `${(row.maintenance / row.total) * 100}%` }}
                          title={`${row.maintenance} maintenance`}
                        />
                      </>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {row.available} free · {row.occupied} in-house · {row.maintenance} maintenance
                  </p>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Reservation mix & upcoming">
            <dl className="grid grid-cols-2 gap-3">
              <MixPill label="Provisional" value={bookingMix.provisional} tone="amber" />
              <MixPill label="Confirmed" value={bookingMix.confirmed} tone="emerald" />
              <MixPill label="Complementary" value={bookingMix.complementary} tone="yellow" />
              <MixPill label="Checked in" value={bookingMix["checked-in"]} tone="violet" />
            </dl>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Next check-ins (14 days)
            </p>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingStays.length === 0 ? (
                <li className="py-4 text-center text-sm text-slate-500">No upcoming arrivals.</li>
              ) : (
                upcomingStays.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {b.guestName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Room {getRoomNumber(b.roomId)} · {b.checkIn}
                      </p>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </li>
                ))
              )}
            </ul>
            <Link
              href="/admin/prices"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <IndianRupee className="h-4 w-4" />
              Manage segment rates →
            </Link>
          </Panel>
        </section>
      </main>
    </>
  );
}

function HeroStats({
  available,
  activeBookings,
  categories,
}: {
  available: number;
  activeBookings: number;
  categories: number;
}) {
  const items = [
    { label: "Ready now", value: available },
    { label: "Live bookings", value: activeBookings },
    { label: "Categories", value: categories },
  ];
  return (
    <div className="grid w-full grid-cols-3 gap-2 rounded-xl bg-white/15 p-3 backdrop-blur-md sm:gap-3 sm:rounded-2xl sm:p-4">
      {items.map((item) => (
        <div key={item.label} className="text-center">
          <p className="text-xl font-semibold tabular-nums sm:text-2xl">{item.value}</p>
          <p className="mt-0.5 text-[10px] leading-tight text-indigo-100 sm:text-xs">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

function Panel({
  title,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const bodyPad = title ? "mt-4" : "";
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-md shadow-slate-200/25 backdrop-blur sm:p-6 sm:shadow-lg sm:shadow-slate-200/30 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/20 ${className}`}
    >
      {title ? (
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      ) : null}
      <div className={`${bodyPad} ${bodyClassName}`.trim()}>{children}</div>
    </div>
  );
}

type OutlookRow = {
  ymd: string;
  weekday: string;
  label: string;
  occupancyPct: number;
  occupied: number;
  inventory: number;
};

function barTone(pct: number) {
  if (pct >= 85) return "from-emerald-500 to-teal-500";
  if (pct >= 50) return "from-indigo-500 to-violet-500";
  if (pct > 0) return "from-amber-400 to-orange-500";
  return "from-slate-300/90 to-slate-400/90 dark:from-slate-600 dark:to-slate-500";
}

function OccupancyBarChart({
  rows,
  todayYmd,
  className = "",
}: {
  rows: OutlookRow[];
  todayYmd: string;
  className?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        No occupancy data for this window.
      </p>
    );
  }

  const peak = Math.max(...rows.map((r) => r.occupancyPct), 0);
  const scaleMax =
    peak === 0 ? 100 : Math.min(100, Math.max(10, Math.ceil((peak * 1.1) / 5) * 5));
  const yTicks = [scaleMax, Math.round(scaleMax / 2), 0];
  const scaled = scaleMax < 100;

  const dayColClass = "w-10 shrink-0 md:min-w-0 md:flex-1";
  const dayGapClass = "gap-2 md:gap-2.5";

  return (
    <div
      className={`mt-3 flex max-w-full min-h-[220px] flex-col overflow-hidden rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50/90 to-white px-2 py-3 sm:mt-4 sm:min-h-[260px] sm:px-4 sm:py-3 dark:border-slate-800 dark:from-slate-900/60 dark:to-slate-900/30 ${className}`}
    >
      <div className="flex min-h-0 max-w-full flex-1 gap-2 md:gap-3">
        <div className="flex w-9 shrink-0 flex-col justify-between self-stretch pb-[3.25rem] pt-1 text-right text-[10px] font-medium tabular-nums text-slate-400 md:pb-8">
          {yTicks.map((t) => (
            <span key={t}>{t}%</span>
          ))}
        </div>

        <div className="min-w-0 max-w-full flex-1 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] md:overflow-x-visible">
          <div className="w-max min-w-full md:w-full">
            <div className="relative flex min-h-[11.5rem] flex-col md:min-h-[14rem]">
              <div className="relative min-h-[9.5rem] flex-1 sm:min-h-[11.5rem]">
                {yTicks.map((t) => (
                  <div
                    key={`grid-${t}`}
                    className="pointer-events-none absolute left-0 right-0 z-0 border-t border-dashed border-slate-200/90 dark:border-slate-700/80"
                    style={{ bottom: `${(t / scaleMax) * 100}%` }}
                  />
                ))}

                <div className={`absolute inset-0 z-[1] flex items-end ${dayGapClass}`}>
                  {rows.map((row) => {
                    const ratio = scaleMax > 0 ? row.occupancyPct / scaleMax : 0;
                    const barPct = row.occupancyPct > 0 ? Math.max(ratio * 100, 8) : 4;
                    const isToday = row.ymd === todayYmd;

                    return (
                      <div
                        key={row.ymd}
                        className={`group flex h-full flex-col justify-end ${dayColClass}`}
                      >
                        <div
                          className="relative w-full min-h-[3px] transition-[height] duration-300"
                          style={{ height: `${barPct}%` }}
                        >
                          {row.occupancyPct > 0 ? (
                            <span className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold tabular-nums text-slate-700 dark:text-slate-200">
                              {row.occupancyPct}%
                            </span>
                          ) : null}
                          <div
                            className={`h-full w-full rounded-t-md bg-gradient-to-t shadow-sm ring-1 ring-inset ring-black/5 transition group-hover:brightness-110 ${barTone(row.occupancyPct)} ${
                              isToday
                                ? "ring-2 ring-indigo-400/80 ring-offset-1 ring-offset-transparent"
                                : ""
                            }`}
                            title={`${row.label} · ${row.occupied}/${row.inventory} rooms · ${row.occupancyPct}%`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 border-t border-slate-300/80 dark:border-slate-600" />

              <div className={`mt-2 flex ${dayGapClass}`}>
                {rows.map((row) => {
                  const isToday = row.ymd === todayYmd;
                  return (
                    <div key={`${row.ymd}-x`} className={`text-center ${dayColClass}`}>
                      <p
                        className={`text-[11px] font-semibold leading-tight ${
                          isToday
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {row.weekday.slice(0, 3)}
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                        {row.ymd.slice(8)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[10px] text-slate-400 md:hidden">Swipe inside chart for all days →</p>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:mt-3 sm:ml-11">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-gradient-to-t from-amber-400 to-orange-500" />
          Occupancy %
        </span>
        {scaled ? (
          <span>
            Chart scaled to <strong className="font-semibold text-slate-600 dark:text-slate-300">{scaleMax}%</strong>{" "}
            peak in window
          </span>
        ) : (
          <span>Full 0–100% scale</span>
        )}
        <span className="text-indigo-600 dark:text-indigo-400">Today highlighted</span>
      </div>
    </div>
  );
}

function RoomStatusRing({
  available,
  occupied,
  maintenance,
}: {
  available: number;
  occupied: number;
  maintenance: number;
}) {
  const total = available + occupied + maintenance;
  if (total === 0) return null;

  const pct = (n: number) => `${(n / total) * 100}%`;

  return (
    <div className="w-full shrink-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5 sm:min-w-[10rem] sm:w-auto dark:border-slate-800 dark:bg-slate-800/50">
      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Room mix now</p>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <span className="bg-amber-500" style={{ width: pct(occupied) }} title="Occupied" />
        <span className="bg-emerald-500" style={{ width: pct(available) }} title="Available" />
        <span className="bg-slate-400" style={{ width: pct(maintenance) }} title="Maintenance" />
      </div>
      <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="text-amber-600 dark:text-amber-400">{occupied}</span> occ ·{" "}
        <span className="text-emerald-600 dark:text-emerald-400">{available}</span> free ·{" "}
        <span className="text-slate-500">{maintenance}</span> maint.
      </p>
    </div>
  );
}

function MovementRow({
  type,
  guest,
  room,
  meta,
  status,
}: {
  type: "arrival" | "departure";
  guest: string;
  room: string;
  meta: string;
  status: Booking["status"];
}) {
  const Icon = type === "arrival" ? ArrowDownLeft : ArrowUpRight;
  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          type === "arrival"
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            : "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"
        }`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {type === "arrival" ? "Arrival" : "Departure"} · {guest}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Room {room}
          {meta ? ` · ${meta}` : ""}
        </p>
      </div>
      <BookingStatusBadge status={status} />
    </li>
  );
}

function MixPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "amber" | "emerald" | "yellow" | "violet";
}) {
  const bg =
    tone === "amber"
      ? "bg-amber-50 dark:bg-amber-950/40"
      : tone === "emerald"
        ? "bg-emerald-50 dark:bg-emerald-950/40"
        : tone === "yellow"
          ? "bg-yellow-50 dark:bg-yellow-950/40"
          : "bg-violet-50 dark:bg-violet-950/40";
  const text =
    tone === "amber"
      ? "text-amber-900 dark:text-amber-200"
      : tone === "emerald"
        ? "text-emerald-900 dark:text-emerald-200"
        : tone === "yellow"
          ? "text-yellow-900 dark:text-yellow-200"
          : "text-violet-900 dark:text-violet-200";
  return (
    <div className={`rounded-xl px-3 py-2.5 ${bg}`}>
      <dt className={`text-[11px] font-semibold uppercase tracking-wide opacity-80 ${text}`}>{label}</dt>
      <dd className={`mt-0.5 text-2xl font-semibold tabular-nums ${text}`}>{value}</dd>
    </div>
  );
}