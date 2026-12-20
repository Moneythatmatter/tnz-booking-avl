"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  LineChart,
  Moon,
  PieChart,
  Plane,
  Users,
  Wallet,
} from "lucide-react";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { useDemoStore } from "@/components/providers/demo-store";
import { matchesSearch } from "@/lib/list-search";
import {
  TableShell,
  tableBodyDivideClass,
  tableDivideClass,
  tableHeadClass,
  tableRowHoverClass,
} from "@/components/ui/table-shell";
import { StatCard } from "@/components/ui/stat-card";
import { modalInputClass } from "@/components/ui/floating-modal";
import { formatCurrency } from "@/lib/format";
import {
  REPORT_TYPES,
  type ReportGranularity,
  type ReportTypeId,
  buildArrivalsDepartures,
  buildChannelMix,
  buildOccupancyReport,
  buildRevenueBySegment,
  defaultRangeFromToday,
} from "@/lib/reports";
import { addDays, parseYmd, toYmd } from "@/lib/availability-dates";
import { BookingStatusBadge } from "@/components/ui/badge";

const RANGE_PRESETS = [7, 14, 30] as const;

type OccupancyRow = {
  ymd: string;
  weekday: string;
  label: string;
  occupied: number;
  inventory: number;
  occupancyPct: number;
  estRevenue: number;
};

export function AdminReportsPanel() {
  const store = useDemoStore();
  const ctx = useMemo(
    () => ({
      rooms: store.rooms,
      bookings: store.bookings,
      categories: store.categories,
      travelAgents: store.travelAgents,
      marketSegments: store.marketSegments,
      segmentRates: store.segmentRates,
    }),
    [
      store.rooms,
      store.bookings,
      store.categories,
      store.travelAgents,
      store.marketSegments,
      store.segmentRates,
    ],
  );

  const [reportId, setReportId] = useState<ReportTypeId>("forecast");
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [granularity, setGranularity] = useState<ReportGranularity>("day");
  const [rangeReady, setRangeReady] = useState(false);
  const [rowSearch, setRowSearch] = useState("");

  useEffect(() => {
    const range = defaultRangeFromToday(14);
    setRangeFrom(range.from);
    setRangeTo(range.to);
    setRangeReady(true);
  }, []);

  useEffect(() => {
    if (reportId === "monthly-occupancy") setGranularity("month");
    if (reportId === "forecast") setGranularity("day");
  }, [reportId]);

  const meta = REPORT_TYPES.find((r) => r.id === reportId)!;

  const rangeToExclusive = useMemo(() => {
    if (!rangeTo) return "";
    return toYmd(addDays(parseYmd(rangeTo), 1));
  }, [rangeTo]);

  const occupancyReport = useMemo(() => {
    if (!rangeFrom || !rangeTo) {
      return { rows: [] as OccupancyRow[], avgOccupancy: 0, totalRoomNightsSold: 0, totalEstRevenue: 0 };
    }
    return buildOccupancyReport(ctx, rangeFrom, rangeTo, granularity);
  }, [ctx, granularity, rangeFrom, rangeTo]);

  const segmentRevenue = useMemo(
    () => buildRevenueBySegment(ctx, rangeFrom, rangeToExclusive),
    [ctx, rangeFrom, rangeToExclusive],
  );

  const movements = useMemo(
    () => buildArrivalsDepartures(ctx.bookings, rangeFrom, rangeTo),
    [ctx, rangeFrom, rangeTo],
  );

  const channelMix = useMemo(
    () => buildChannelMix(ctx, rangeFrom, rangeToExclusive),
    [ctx, rangeFrom, rangeToExclusive],
  );

  const rangeDayCount = useMemo(() => {
    if (!rangeFrom || !rangeTo || rangeTo < rangeFrom) return 0;
    return Math.round((parseYmd(rangeTo).getTime() - parseYmd(rangeFrom).getTime()) / 86_400_000) + 1;
  }, [rangeFrom, rangeTo]);

  if (!rangeReady) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">Preparing reports…</p>
    );
  }

  return (
    <div className="space-y-5">
      <ReportKpiStrip
        reportId={reportId}
        occupancyReport={occupancyReport}
        segmentRevenue={segmentRevenue}
        movements={movements}
        channelMix={channelMix}
        rangeDayCount={rangeDayCount}
        rangeFrom={rangeFrom}
        rangeTo={rangeTo}
      />

      <ReportToolbar
        reportId={reportId}
        onReportChange={setReportId}
        blurb={meta.blurb}
        rangeFrom={rangeFrom}
        rangeTo={rangeTo}
        onRangeFromChange={setRangeFrom}
        onRangeToChange={setRangeTo}
        granularity={granularity}
        onGranularityChange={setGranularity}
        onRangePreset={(days) => {
          const from = toYmd(new Date());
          setRangeFrom(from);
          setRangeTo(toYmd(addDays(parseYmd(from), days - 1)));
        }}
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <AdminListToolbar
          search={rowSearch}
          onSearchChange={setRowSearch}
          placeholder="Search rows in this report…"
        />
      </section>

      {reportId === "forecast" || reportId === "monthly-occupancy" ? (
        <OccupancyTableView
          title={occupancyTitle(reportId, rangeFrom, rangeTo, granularity)}
          subtitle={occupancySubtitle(granularity, occupancyReport.avgOccupancy)}
          rows={occupancyReport.rows}
          granularity={granularity}
          showRevenue={reportId === "forecast"}
          search={rowSearch}
        />
      ) : null}

      {reportId === "revenue-segment" ? (
        <SegmentRevenueView
          rows={segmentRevenue}
          from={rangeFrom}
          to={rangeTo}
          search={rowSearch}
        />
      ) : null}

      {reportId === "arrivals-departures" ? (
        <MovementsView
          rows={movements}
          getRoomNumber={store.getRoomNumber}
          from={rangeFrom}
          to={rangeTo}
          search={rowSearch}
        />
      ) : null}

      {reportId === "channel-mix" ? (
        <ChannelMixView data={channelMix} from={rangeFrom} to={rangeTo} search={rowSearch} />
      ) : null}
    </div>
  );
}

const sectionLabel =
  "text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";

const filterDateInputClass = `${modalInputClass} !mt-1 min-w-0 py-2`;
const filterSelectClass = `${modalInputClass} !mt-1 w-full min-w-[10.5rem] py-2 pr-9`;

function ReportToolbar({
  reportId,
  onReportChange,
  blurb,
  rangeFrom,
  rangeTo,
  onRangeFromChange,
  onRangeToChange,
  granularity,
  onGranularityChange,
  onRangePreset,
}: {
  reportId: ReportTypeId;
  onReportChange: (id: ReportTypeId) => void;
  blurb: string;
  rangeFrom: string;
  rangeTo: string;
  onRangeFromChange: (v: string) => void;
  onRangeToChange: (v: string) => void;
  granularity: ReportGranularity;
  onGranularityChange: (g: ReportGranularity) => void;
  onRangePreset: (days: (typeof RANGE_PRESETS)[number]) => void;
}) {
  const showGranularity = reportId === "forecast" || reportId === "monthly-occupancy";
  const showPresets = showGranularity;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-5">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3 lg:flex-nowrap">
        <label className="w-full min-w-[11rem] shrink-0 sm:w-auto lg:min-w-[13rem]">
          <span className={sectionLabel}>Report type</span>
          <select
            className={filterSelectClass}
            value={reportId}
            title={blurb}
            onChange={(e) => onReportChange(e.target.value as ReportTypeId)}
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        {showPresets ? (
          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {RANGE_PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onRangePreset(d)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/40"
              >
                {d} days
              </button>
            ))}
          </div>
        ) : null}

        <div className="grid min-w-[14rem] flex-1 grid-cols-2 gap-3 sm:max-w-sm">
          <label className="min-w-0 text-sm">
            <span className={sectionLabel}>From</span>
            <input
              type="date"
              className={filterDateInputClass}
              value={rangeFrom}
              onChange={(e) => onRangeFromChange(e.target.value)}
            />
          </label>
          <label className="min-w-0 text-sm">
            <span className={sectionLabel}>To</span>
            <input
              type="date"
              className={filterDateInputClass}
              value={rangeTo}
              onChange={(e) => onRangeToChange(e.target.value)}
            />
          </label>
        </div>

        {showGranularity ? (
          <div className="w-full shrink-0 sm:w-48 lg:ml-auto lg:w-52">
            <p className={`${sectionLabel} mb-1`}>Group by</p>
            <GranularityToggle value={granularity} onChange={onGranularityChange} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ReportKpiStrip({
  reportId,
  occupancyReport,
  segmentRevenue,
  movements,
  channelMix,
  rangeDayCount,
  rangeFrom,
  rangeTo,
}: {
  reportId: ReportTypeId;
  occupancyReport: ReturnType<typeof buildOccupancyReport>;
  segmentRevenue: ReturnType<typeof buildRevenueBySegment>;
  movements: ReturnType<typeof buildArrivalsDepartures>;
  channelMix: ReturnType<typeof buildChannelMix>;
  rangeDayCount: number;
  rangeFrom: string;
  rangeTo: string;
}) {
  const cards = useMemo(() => {
    switch (reportId) {
      case "forecast":
        return [
          { label: "Avg. occupancy", value: `${occupancyReport.avgOccupancy}%`, icon: LineChart, tone: "indigo" as const },
          {
            label: `Room nights (${rangeDayCount}d)`,
            value: occupancyReport.totalRoomNightsSold,
            icon: Moon,
            tone: "cyan" as const,
          },
          {
            label: "Est. room revenue",
            value: formatCurrency(occupancyReport.totalEstRevenue),
            icon: Wallet,
            tone: "emerald" as const,
          },
        ];
      case "monthly-occupancy": {
        const peak = occupancyReport.rows.reduce(
          (best, r) => (r.occupancyPct > best ? r.occupancyPct : best),
          0,
        );
        return [
          {
            label: "Room nights sold",
            value: occupancyReport.totalRoomNightsSold,
            icon: BarChart3,
            tone: "indigo" as const,
          },
          { label: "Avg. occupancy", value: `${occupancyReport.avgOccupancy}%`, icon: LineChart, tone: "amber" as const },
          { label: "Peak period", value: `${peak}%`, icon: Moon, tone: "cyan" as const },
        ];
      }
      case "revenue-segment": {
        const total = segmentRevenue.reduce((s, r) => s + r.revenue, 0);
        const nights = segmentRevenue.reduce((s, r) => s + r.roomNights, 0);
        return [
          { label: "Total revenue", value: formatCurrency(total), icon: Wallet, tone: "emerald" as const },
          { label: "Segments", value: segmentRevenue.length, icon: PieChart, tone: "indigo" as const },
          { label: "Room nights", value: nights, icon: Moon, tone: "cyan" as const },
        ];
      }
      case "arrivals-departures": {
        const arrivals = movements.filter((m) => m.type === "arrival").length;
        const departures = movements.filter((m) => m.type === "departure").length;
        return [
          { label: "Arrivals", value: arrivals, icon: ArrowDownLeft, tone: "emerald" as const },
          { label: "Departures", value: departures, icon: ArrowUpRight, tone: "cyan" as const },
          { label: "Movements", value: movements.length, icon: Users, tone: "indigo" as const },
        ];
      }
      case "channel-mix": {
        const agent = channelMix.rows.find((r) => r.channel === "Travel agent");
        const direct = channelMix.rows.find((r) => r.channel === "Direct / walk-in");
        return [
          { label: "Room nights", value: channelMix.totalNights, icon: Moon, tone: "indigo" as const },
          { label: "Travel agent", value: `${agent?.sharePct ?? 0}%`, icon: Plane, tone: "cyan" as const },
          { label: "Direct", value: `${direct?.sharePct ?? 0}%`, icon: Users, tone: "emerald" as const },
        ];
      }
      default:
        return [];
    }
  }, [
    reportId,
    occupancyReport,
    rangeDayCount,
    rangeFrom,
    rangeTo,
    segmentRevenue,
    movements,
    channelMix,
  ]);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <StatCard
          key={card.label}
          label={card.label}
          value={card.value}
          icon={card.icon}
          tone={card.tone}
        />
      ))}
    </div>
  );
}

function GranularityToggle({
  value,
  onChange,
}: {
  value: ReportGranularity;
  onChange: (g: ReportGranularity) => void;
}) {
  const options: { id: ReportGranularity; label: string }[] = [
    { id: "day", label: "Day" },
    { id: "month", label: "Month" },
    { id: "year", label: "Year" },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-600 dark:bg-slate-950">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            value === opt.id
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function OccupancyTableView({
  title,
  subtitle,
  rows,
  showRevenue,
  granularity,
  search,
}: {
  title: string;
  subtitle: string;
  rows: OccupancyRow[];
  showRevenue: boolean;
  granularity: ReportGranularity;
  search: string;
}) {
  const visibleRows = useMemo(() => {
    return rows.filter((row) =>
      matchesSearch(
        search,
        row.label,
        row.weekday,
        row.ymd,
        row.occupied,
        row.inventory,
        row.occupancyPct,
        row.estRevenue,
      ),
    );
  }, [rows, search]);

  const periodCol =
    granularity === "day" ? "Date" : granularity === "month" ? "Month" : "Year";
  return (
    <TableShell>
      <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:px-6">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>
      <div className="max-h-[min(28rem,55vh)] overflow-auto">
        <table className={`min-w-full text-left text-sm ${tableDivideClass}`}>
          <thead className={`${tableHeadClass} sticky top-0 z-10 backdrop-blur-sm`}>
            <tr>
              <th className="px-4 py-2.5 font-medium sm:px-6">{periodCol}</th>
              <th className="min-w-[10rem] px-4 py-2.5 font-medium sm:px-6">Occupancy</th>
              <th className="px-4 py-2.5 font-medium sm:px-6">Rooms</th>
              {showRevenue ? (
                <th className="px-4 py-2.5 text-right font-medium sm:px-6">Est. revenue</th>
              ) : null}
            </tr>
          </thead>
          <tbody className={tableBodyDivideClass}>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={showRevenue ? 4 : 3} className="px-6 py-10 text-center text-slate-500">
                  {rows.length === 0
                    ? "No data for this period."
                    : "No rows match your search."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.ymd} className={tableRowHoverClass}>
                  <td className="whitespace-nowrap px-4 py-2 sm:px-6">
                    {granularity === "day" ? (
                      <>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {row.weekday}, {row.label}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400">{row.ymd}</span>
                      </>
                    ) : (
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {row.label}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 sm:px-6">
                    <OccupancyBar pct={row.occupancyPct} />
                  </td>
                  <td className="px-4 py-2 tabular-nums text-slate-700 dark:text-slate-300 sm:px-6">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{row.occupied}</span>
                    <span className="text-slate-400"> / {row.inventory}</span>
                  </td>
                  {showRevenue ? (
                    <td className="px-4 py-2 text-right tabular-nums font-medium text-slate-900 dark:text-slate-100 sm:px-6">
                      {row.estRevenue > 0 ? formatCurrency(row.estRevenue) : "—"}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </TableShell>
  );
}

function OccupancyBar({ pct }: { pct: number }) {
  const tone =
    pct >= 85 ? "bg-emerald-500" : pct >= 50 ? "bg-indigo-500" : pct > 0 ? "bg-amber-500" : "bg-slate-200 dark:bg-slate-700";
  return (
    <div className="flex max-w-xs items-center gap-2">
      <div className="h-2 min-w-[5rem] flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className="w-9 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400">
        {pct}%
      </span>
    </div>
  );
}

function SegmentRevenueView({
  rows,
  from,
  to,
  search,
}: {
  rows: ReturnType<typeof buildRevenueBySegment>;
  from: string;
  to: string;
  search: string;
}) {
  const visibleRows = useMemo(
    () =>
      rows.filter((row) =>
        matchesSearch(search, row.code, row.name, row.bookingCount, row.roomNights, row.revenue),
      ),
    [rows, search],
  );
  const total = visibleRows.reduce((s, r) => s + r.revenue, 0);
  return (
    <TableShell>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:px-6">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Revenue by segment</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CalendarRange className="h-3.5 w-3.5" />
            {from} → {to}
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className={`min-w-full text-left text-sm ${tableDivideClass}`}>
          <thead className={tableHeadClass}>
            <tr>
              <th className="px-5 py-2.5 font-medium sm:px-6">Segment</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Bookings</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Room nights</th>
              <th className="px-5 py-2.5 text-right font-medium sm:px-6">Revenue</th>
            </tr>
          </thead>
          <tbody className={tableBodyDivideClass}>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                  {rows.length === 0
                    ? "No qualifying stays in this range."
                    : "No rows match your search."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.segmentId} className={tableRowHoverClass}>
                  <td className="px-5 py-2.5 sm:px-6">
                    <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                      {row.code}
                    </span>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
                  </td>
                  <td className="px-5 py-2.5 tabular-nums sm:px-6">{row.bookingCount}</td>
                  <td className="px-5 py-2.5 tabular-nums sm:px-6">{row.roomNights}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums font-medium sm:px-6">
                    {formatCurrency(row.revenue)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {visibleRows.length > 0 ? (
            <tfoot className="border-t border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/50">
              <tr>
                <td colSpan={3} className="px-5 py-2.5 text-sm font-semibold text-slate-700 sm:px-6 dark:text-slate-300">
                  Total
                </td>
                <td className="px-5 py-2.5 text-right text-base font-bold tabular-nums text-indigo-700 sm:px-6 dark:text-indigo-300">
                  {formatCurrency(total)}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </TableShell>
  );
}

function MovementsView({
  rows,
  getRoomNumber,
  from,
  to,
  search,
}: {
  rows: ReturnType<typeof buildArrivalsDepartures>;
  getRoomNumber: (id: string) => string;
  from: string;
  to: string;
  search: string;
}) {
  const visibleRows = useMemo(
    () =>
      rows.filter((row) =>
        matchesSearch(
          search,
          row.ymd,
          row.type,
          row.booking.guestName,
          getRoomNumber(row.booking.roomId),
          row.booking.checkIn,
          row.booking.checkOut,
          row.booking.status,
        ),
      ),
    [rows, search, getRoomNumber],
  );

  return (
    <TableShell>
      <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:px-6">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Arrivals & departures</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {from} → {to} · excludes cancelled
        </p>
      </div>
      <div className="max-h-[min(28rem,55vh)] overflow-auto">
        <table className={`min-w-full text-left text-sm ${tableDivideClass}`}>
          <thead className={`${tableHeadClass} sticky top-0 z-10`}>
            <tr>
              <th className="px-5 py-2.5 font-medium sm:px-6">Date</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Type</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Guest</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Room</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Stay</th>
              <th className="px-5 py-2.5 font-medium sm:px-6">Status</th>
            </tr>
          </thead>
          <tbody className={tableBodyDivideClass}>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                  {rows.length === 0
                    ? "No arrivals or departures in this window."
                    : "No rows match your search."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr
                  key={`${row.booking.id}-${row.type}-${row.ymd}`}
                  className={tableRowHoverClass}
                >
                  <td className="px-5 py-2 font-mono text-xs text-slate-600 sm:px-6">{row.ymd}</td>
                  <td className="px-5 py-2 sm:px-6">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        row.type === "arrival"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                          : "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
                      }`}
                    >
                      {row.type === "arrival" ? "In" : "Out"}
                    </span>
                  </td>
                  <td className="px-5 py-2 font-medium text-slate-900 dark:text-slate-100 sm:px-6">
                    {row.booking.guestName}
                  </td>
                  <td className="px-5 py-2 sm:px-6">{getRoomNumber(row.booking.roomId)}</td>
                  <td className="px-5 py-2 text-xs text-slate-600 dark:text-slate-400 sm:px-6">
                    {row.booking.checkIn} → {row.booking.checkOut}
                  </td>
                  <td className="px-5 py-2 sm:px-6">
                    <BookingStatusBadge status={row.booking.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </TableShell>
  );
}

function ChannelMixView({
  data,
  from,
  to,
  search,
}: {
  data: ReturnType<typeof buildChannelMix>;
  from: string;
  to: string;
  search: string;
}) {
  const visibleChannelRows = useMemo(
    () =>
      data.rows.filter((row) =>
        matchesSearch(search, row.channel, row.sharePct, row.bookings, row.roomNights),
      ),
    [data.rows, search],
  );

  if (visibleChannelRows.length === 0 && data.rows.length > 0) {
    return (
      <p className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        No channels match your search.
      </p>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {visibleChannelRows.map((row) => (
        <TableShell key={row.channel}>
          <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{row.channel}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {row.sharePct}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">of room nights</p>
          </div>
          <div className="space-y-3 px-5 py-4">
            <OccupancyBar pct={row.sharePct} />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {row.bookings} booking{row.bookings === 1 ? "" : "s"} · {row.roomNights} nights
            </p>
          </div>
        </TableShell>
      ))}
      <TableShell>
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Period</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {from} → {to}
          </p>
        </div>
        <div className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">
          <p className="text-2xl font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
            {data.totalNights}
          </p>
          <p className="mt-1">total room nights in range</p>
        </div>
      </TableShell>
    </div>
  );
}

function occupancyTitle(
  reportId: ReportTypeId,
  from: string,
  to: string,
  granularity: ReportGranularity,
): string {
  const group =
    granularity === "day" ? "Daily" : granularity === "month" ? "Monthly" : "Yearly";
  const prefix = reportId === "forecast" ? "Occupancy forecast" : "Occupancy";
  return `${prefix} · ${group} · ${from} → ${to}`;
}

function occupancySubtitle(granularity: ReportGranularity, avg: number): string {
  const sold =
    granularity === "day"
      ? "Per-day sold rooms and estimated revenue"
      : "Aggregated sold room-nights and revenue";
  return `${sold} · period average ${avg}% · maintenance rooms excluded from inventory`;
}
