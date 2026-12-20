import {
  addDays,
  blockingBookingStatuses,
  buildDayRange,
  formatDayHeader,
  monthBounds,
  nightsInStay,
  parseYmd,
  toYmd,
} from "@/lib/availability-dates";
import { quoteSegmentStay } from "@/lib/segment-rate-quote";
import type {
  Booking,
  MarketSegment,
  Room,
  RoomCategory,
  SegmentRate,
  TravelAgent,
} from "@/lib/types";

export const REPORT_TYPES = [
  {
    id: "forecast",
    label: "Occupancy forecast",
    blurb: "Forward-looking sold rooms, occupancy %, and estimated room revenue.",
  },
  {
    id: "monthly-occupancy",
    label: "Monthly occupancy",
    blurb: "Night-by-night occupancy for a calendar month.",
  },
  {
    id: "revenue-segment",
    label: "Revenue by segment",
    blurb: "Estimated stay revenue grouped by market segment.",
  },
  {
    id: "arrivals-departures",
    label: "Arrivals & departures",
    blurb: "Who is checking in or out in the selected window.",
  },
  {
    id: "channel-mix",
    label: "Channel mix",
    blurb: "Direct vs travel-agent bookings and night share.",
  },
] as const;

export type ReportTypeId = (typeof REPORT_TYPES)[number]["id"];

export type ReportContext = {
  rooms: Room[];
  bookings: Booking[];
  categories: RoomCategory[];
  travelAgents: TravelAgent[];
  marketSegments: MarketSegment[];
  segmentRates: SegmentRate[];
};

function isBlockingBooking(booking: Booking): boolean {
  return blockingBookingStatuses.has(booking.status);
}

function sellableRoomsOnDate(rooms: Room[]): Room[] {
  return rooms.filter((room) => room.status !== "maintenance");
}

function occupiedRoomsOnDate(rooms: Room[], bookings: Booking[], ymd: string): number {
  let count = 0;
  for (const room of sellableRoomsOnDate(rooms)) {
    const booked = bookings.some(
      (b) =>
        b.roomId === room.id &&
        isBlockingBooking(b) &&
        b.checkIn <= ymd &&
        ymd < b.checkOut,
    );
    if (booked) count += 1;
  }
  return count;
}

function nightlyRateForBooking(
  booking: Booking,
  ymd: string,
  ctx: ReportContext,
): number {
  const room = ctx.rooms.find((r) => r.id === booking.roomId);
  const category = room
    ? ctx.categories.find((c) => c.id === room.categoryId)
    : undefined;
  const fallback = category?.baseRate ?? 0;

  if (booking.travelAgentId) {
    const agent = ctx.travelAgents.find((a) => a.id === booking.travelAgentId);
    if (agent) {
      const quote = quoteSegmentStay(
        ctx.segmentRates,
        agent.marketSegmentId,
        ymd,
        toYmd(addDays(parseYmd(ymd), 1)),
      );
      if (quote.ok && quote.lines[0]) return quote.lines[0].amount;
    }
  }

  return fallback;
}

export function revenueForBooking(
  booking: Booking,
  ctx: ReportContext,
  onlyNightsIn?: { from: string; toExclusive: string },
): number {
  if (booking.status === "cancelled") return 0;

  const nights = nightsInStay(booking.checkIn, booking.checkOut);
  let sum = 0;
  for (const ymd of nights) {
    if (onlyNightsIn) {
      if (ymd < onlyNightsIn.from || ymd >= onlyNightsIn.toExclusive) continue;
    }
    sum += nightlyRateForBooking(booking, ymd, ctx);
  }
  return sum;
}

export type ForecastDayRow = {
  ymd: string;
  label: string;
  weekday: string;
  inventory: number;
  occupied: number;
  occupancyPct: number;
  estRevenue: number;
};

export type ReportGranularity = "day" | "month" | "year";

function daysInInclusiveRange(fromYmd: string, toYmdInclusive: string): Date[] {
  if (!fromYmd || !toYmdInclusive || toYmdInclusive < fromYmd) return [];
  const start = parseYmd(fromYmd);
  const end = parseYmd(toYmdInclusive);
  const count = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (count <= 0 || count > 366 * 5) return [];
  return buildDayRange(start, count);
}

function buildDailyOccupancyRows(
  ctx: ReportContext,
  fromYmd: string,
  toYmdInclusive: string,
): ForecastDayRow[] {
  return daysInInclusiveRange(fromYmd, toYmdInclusive).map((d) => {
    const ymd = toYmd(d);
    const { weekday, label } = formatDayHeader(d);
    const inventory = sellableRoomsOnDate(ctx.rooms).length;
    const occupied = occupiedRoomsOnDate(ctx.rooms, ctx.bookings, ymd);
    const occupancyPct = inventory > 0 ? Math.round((occupied / inventory) * 100) : 0;

    let estRevenue = 0;
    for (const booking of ctx.bookings) {
      if (!isBlockingBooking(booking)) continue;
      if (!(booking.checkIn <= ymd && ymd < booking.checkOut)) continue;
      estRevenue += nightlyRateForBooking(booking, ymd, ctx);
    }

    return { ymd, label, weekday, inventory, occupied, occupancyPct, estRevenue };
  });
}

function bucketLabel(key: string, granularity: Exclude<ReportGranularity, "day">): string {
  if (granularity === "year") return key;
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function aggregateOccupancyRows(
  daily: ForecastDayRow[],
  granularity: ReportGranularity,
): ForecastDayRow[] {
  if (granularity === "day") return daily;
  const groups = new Map<string, ForecastDayRow[]>();
  for (const row of daily) {
    const key = granularity === "month" ? row.ymd.slice(0, 7) : row.ymd.slice(0, 4);
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, items]) => {
      const occupied = items.reduce((s, r) => s + r.occupied, 0);
      const estRevenue = items.reduce((s, r) => s + r.estRevenue, 0);
      const occupancyPct =
        items.length > 0
          ? Math.round(items.reduce((s, r) => s + r.occupancyPct, 0) / items.length)
          : 0;
      const inventory =
        items.length > 0
          ? Math.round(items.reduce((s, r) => s + r.inventory, 0) / items.length)
          : 0;
      return {
        ymd: granularity === "month" ? `${key}-01` : `${key}-01-01`,
        label: bucketLabel(key, granularity),
        weekday: "—",
        inventory,
        occupied,
        occupancyPct,
        estRevenue,
      };
    });
}

export function summarizeOccupancyRows(rows: ForecastDayRow[]) {
  const totalRoomNightsSold = rows.reduce((s, r) => s + r.occupied, 0);
  const totalEstRevenue = rows.reduce((s, r) => s + r.estRevenue, 0);
  const avgOccupancy =
    rows.length > 0
      ? Math.round(rows.reduce((s, r) => s + r.occupancyPct, 0) / rows.length)
      : 0;
  return { rows, avgOccupancy, totalRoomNightsSold, totalEstRevenue };
}

/** Occupancy + revenue for an inclusive date range, grouped by day, month, or year. */
export function buildOccupancyReport(
  ctx: ReportContext,
  fromYmd: string,
  toYmdInclusive: string,
  granularity: ReportGranularity = "day",
) {
  const daily = buildDailyOccupancyRows(ctx, fromYmd, toYmdInclusive);
  const rows = aggregateOccupancyRows(daily, granularity);
  return summarizeOccupancyRows(rows);
}

export function buildOccupancyForecast(
  ctx: ReportContext,
  horizonDays: number,
  startYmd?: string,
): {
  rows: ForecastDayRow[];
  avgOccupancy: number;
  totalRoomNightsSold: number;
  totalEstRevenue: number;
} {
  const start = startYmd ? startYmd : toYmd(new Date());
  const end = toYmd(addDays(parseYmd(start), horizonDays - 1));
  return buildOccupancyReport(ctx, start, end, "day");
}

export function buildMonthlyOccupancy(ctx: ReportContext, ym: string) {
  const { checkIn, checkOut } = monthBounds(ym);
  if (!checkIn || !checkOut) return { rows: [] as ForecastDayRow[], ym, avgOccupancy: 0 };

  const start = parseYmd(checkIn);
  const end = parseYmd(checkOut);
  const dayCount = Math.round((end.getTime() - start.getTime()) / (86400000));
  const days = buildDayRange(start, dayCount);

  const rows: ForecastDayRow[] = days.map((d) => {
    const ymd = toYmd(d);
    const { weekday, label } = formatDayHeader(d);
    const inventory = sellableRoomsOnDate(ctx.rooms).length;
    const occupied = occupiedRoomsOnDate(ctx.rooms, ctx.bookings, ymd);
    const occupancyPct = inventory > 0 ? Math.round((occupied / inventory) * 100) : 0;
    return {
      ymd,
      label,
      weekday,
      inventory,
      occupied,
      occupancyPct,
      estRevenue: 0,
    };
  });

  const avgOccupancy =
    rows.length > 0
      ? Math.round(rows.reduce((s, r) => s + r.occupancyPct, 0) / rows.length)
      : 0;

  return { rows, ym, avgOccupancy };
}

export type SegmentRevenueRow = {
  segmentId: string;
  code: string;
  name: string;
  bookingCount: number;
  roomNights: number;
  revenue: number;
};

export function buildRevenueBySegment(
  ctx: ReportContext,
  fromYmd: string,
  toYmdExclusive: string,
): SegmentRevenueRow[] {
  const bySegment = new Map<string, SegmentRevenueRow>();

  function ensureSegment(segmentId: string, code: string, name: string) {
    if (!bySegment.has(segmentId)) {
      bySegment.set(segmentId, {
        segmentId,
        code,
        name,
        bookingCount: 0,
        roomNights: 0,
        revenue: 0,
      });
    }
    return bySegment.get(segmentId)!;
  }

  const fitId = ctx.marketSegments.find((s) => s.code === "FIT")?.id ?? "direct";
  ensureSegment(fitId, "DIRECT", "Direct / walk-in");

  for (const seg of ctx.marketSegments) {
    ensureSegment(seg.id, seg.code, seg.name);
  }

  const countedBookings = new Set<string>();

  for (const booking of ctx.bookings) {
    if (booking.status === "cancelled") continue;
    const nights = nightsInStay(booking.checkIn, booking.checkOut).filter(
      (ymd) => ymd >= fromYmd && ymd < toYmdExclusive,
    );
    if (nights.length === 0) continue;

    let segmentId = fitId;
    let code = "DIRECT";
    let name = "Direct / walk-in";
    if (booking.travelAgentId) {
      const agent = ctx.travelAgents.find((a) => a.id === booking.travelAgentId);
      if (agent) {
        const seg = ctx.marketSegments.find((s) => s.id === agent.marketSegmentId);
        if (seg) {
          segmentId = seg.id;
          code = seg.code;
          name = seg.name;
        }
      }
    }

    const row = ensureSegment(segmentId, code, name);
    if (!countedBookings.has(booking.id)) {
      row.bookingCount += 1;
      countedBookings.add(booking.id);
    }
    row.roomNights += nights.length;
    row.revenue += revenueForBooking(booking, ctx, {
      from: fromYmd,
      toExclusive: toYmdExclusive,
    });
  }

  return [...bySegment.values()]
    .filter((r) => r.bookingCount > 0 || r.roomNights > 0)
    .sort((a, b) => b.revenue - a.revenue);
}

export type MovementRow = {
  type: "arrival" | "departure";
  ymd: string;
  booking: Booking;
};

export function buildArrivalsDepartures(
  bookings: Booking[],
  fromYmd: string,
  toYmdInclusive: string,
): MovementRow[] {
  const rows: MovementRow[] = [];
  for (const booking of bookings) {
    if (booking.status === "cancelled") continue;
    if (booking.checkIn >= fromYmd && booking.checkIn <= toYmdInclusive) {
      rows.push({ type: "arrival", ymd: booking.checkIn, booking });
    }
    const departYmd = booking.checkOut;
    if (departYmd >= fromYmd && departYmd <= toYmdInclusive) {
      rows.push({ type: "departure", ymd: departYmd, booking });
    }
  }
  rows.sort((a, b) => a.ymd.localeCompare(b.ymd) || a.type.localeCompare(b.type));
  return rows;
}

export type ChannelMixRow = {
  channel: string;
  bookings: number;
  roomNights: number;
  sharePct: number;
};

export function buildChannelMix(
  ctx: ReportContext,
  fromYmd: string,
  toYmdExclusive: string,
): { rows: ChannelMixRow[]; totalNights: number } {
  let directBookings = 0;
  let agentBookings = 0;
  let directNights = 0;
  let agentNights = 0;

  for (const booking of ctx.bookings) {
    if (booking.status === "cancelled") continue;
    const nights = nightsInStay(booking.checkIn, booking.checkOut).filter(
      (ymd) => ymd >= fromYmd && ymd < toYmdExclusive,
    );
    if (nights.length === 0) continue;

    if (booking.travelAgentId) {
      agentBookings += 1;
      agentNights += nights.length;
    } else {
      directBookings += 1;
      directNights += nights.length;
    }
  }

  const totalNights = directNights + agentNights;
  const pct = (n: number) => (totalNights > 0 ? Math.round((n / totalNights) * 100) : 0);

  const rows: ChannelMixRow[] = [
    {
      channel: "Travel agent",
      bookings: agentBookings,
      roomNights: agentNights,
      sharePct: pct(agentNights),
    },
    {
      channel: "Direct / walk-in",
      bookings: directBookings,
      roomNights: directNights,
      sharePct: pct(directNights),
    },
  ];

  return { rows, totalNights };
}

export function defaultReportMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function defaultRangeFromToday(days: number): { from: string; to: string } {
  const start = new Date();
  const from = toYmd(start);
  const to = toYmd(addDays(start, days - 1));
  return { from, to };
}