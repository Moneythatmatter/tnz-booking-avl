import type { Booking, Room } from "@/lib/types";
import { PMS } from "@/lib/availability-theme";

/** Calendar cell visual state (not the same as booking.status). */
export type DayCellStatus =
  | "vacant"
  | "provisional"
  | "confirmed"
  | "complementary"
  | "cancelled"
  | "maintenance";

const BLOCKING = new Set<Booking["status"]>([
  "provisional",
  "confirmed",
  "complementary",
  "checked-in",
]);
const OCCUPYING = new Set<Booking["status"]>(["confirmed", "complementary", "checked-in"]);

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Inclusive stay-night bounds from two calendar days (order-independent). */
export function inclusiveYmdRange(a: string, b: string): { from: string; to: string } {
  return a <= b ? { from: a, to: b } : { from: b, to: a };
}

export function isYmdWithinInclusive(ymd: string, from: string, to: string): boolean {
  return ymd >= from && ymd <= to;
}

/** Exclusive check-out date (morning after last night). */
export function checkoutAfterLastNight(lastNightYmd: string): string {
  return toYmd(addDays(parseYmd(lastNightYmd), 1));
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function buildDayRange(start: Date, dayCount: number): Date[] {
  return Array.from({ length: dayCount }, (_, i) => addDays(start, i));
}

export function formatDayHeader(date: Date): { weekday: string; label: string } {
  const weekday = date.toLocaleDateString("en-IN", { weekday: "short" });
  const label = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return { weekday, label };
}

/** Grid label: `DD-MM-YY` (e.g. 20-12-26). */
export function formatDayDmyShort(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear() % 100).padStart(2, "0");
  return `${dd}-${mm}-${yy}`;
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

/** `ym` is `YYYY-MM` — range is entire calendar month [first day, first day of next month). */
export function monthBounds(ym: string): { checkIn: string; checkOut: string } {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return { checkIn: "", checkOut: "" };
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);
  return { checkIn: toYmd(start), checkOut: toYmd(end) };
}

export function ymdToMonthValue(ymd: string): string {
  if (!ymd || ymd.length < 7) return "";
  return ymd.slice(0, 7);
}

export function isToday(date: Date): boolean {
  return toYmd(date) === toYmd(new Date());
}

export function bookingsOnRoomForDate(
  roomId: string,
  ymd: string,
  bookings: Booking[],
): Booking[] {
  return bookings.filter(
    (b) => b.roomId === roomId && b.checkIn <= ymd && ymd < b.checkOut,
  );
}

export function getBookingForRoomOnDate(
  roomId: string,
  ymd: string,
  bookings: Booking[],
): Booking | undefined {
  const onDay = bookingsOnRoomForDate(roomId, ymd, bookings).filter(
    (b) => b.status !== "cancelled",
  );
  const priority: Booking["status"][] = [
    "checked-in",
    "confirmed",
    "complementary",
    "provisional",
  ];
  for (const status of priority) {
    const match = onDay.find((b) => b.status === status);
    if (match) return match;
  }
  return undefined;
}

export function bookingToCellStatus(booking: Booking): DayCellStatus {
  if (booking.status === "provisional") return "provisional";
  if (booking.status === "complementary") return "complementary";
  if (booking.status === "cancelled") return "vacant";
  if (booking.status === "confirmed" || booking.status === "checked-in") return "confirmed";
  return "vacant";
}

export function nightsInStay(checkIn: string, checkOut: string): string[] {
  if (!checkIn || !checkOut || checkOut <= checkIn) return [];
  const nights: string[] = [];
  let cursor = parseYmd(checkIn);
  const end = parseYmd(checkOut);
  while (toYmd(cursor) < toYmd(end)) {
    nights.push(toYmd(cursor));
    cursor = addDays(cursor, 1);
  }
  return nights;
}

export type RangeAvailability = "available" | "blocked" | "maintenance";

export function getRoomRangeAvailability(
  room: Room,
  bookings: Booking[],
  checkIn: string,
  checkOut: string,
): RangeAvailability {
  const nights = nightsInStay(checkIn, checkOut);
  if (nights.length === 0) return "blocked";

  let anyMaintenance = false;
  for (const ymd of nights) {
    const status = getDayCellStatus(room, ymd, bookings);
    if (status === "maintenance" || room.status === "maintenance") {
      anyMaintenance = true;
      break;
    }
    if (status !== "vacant" && status !== "cancelled") {
      return "blocked";
    }
  }
  if (anyMaintenance || room.status === "maintenance") return "maintenance";
  return "available";
}

export function getDayCellStatus(room: Room, ymd: string, bookings: Booking[]): DayCellStatus {
  if (room.status === "maintenance") return "maintenance";
  const booking = getBookingForRoomOnDate(room.id, ymd, bookings);
  if (!booking) return "vacant";
  return bookingToCellStatus(booking);
}

export function cellStatusLabel(status: DayCellStatus): string {
  switch (status) {
    case "vacant":
      return "Vacant";
    case "provisional":
      return "Provisional";
    case "complementary":
      return "Complementary";
    case "confirmed":
      return "Confirmed";
    case "cancelled":
      return "Cancelled";
    case "maintenance":
      return "Maintenance";
  }
}

export const cellBaseClass =
  "min-h-[22px] w-full text-[9px] font-semibold transition";

export const cellBookedClass = "rounded-[5px] border";

export const cellEmptyClass =
  "cursor-pointer border-0 bg-transparent shadow-none outline-none ring-0";

export function cellStatusStyle(status: DayCellStatus): {
  backgroundColor?: string;
  borderColor?: string;
  color?: string;
} {
  if (status === "maintenance") {
    return {
      backgroundColor: PMS.cellMaintenance,
      borderColor: PMS.cellMaintenanceBorder,
      color: "#7f1d1d",
    };
  }
  if (status === "vacant") {
    return {
      backgroundColor: PMS.cellAvailable,
      borderColor: PMS.cellAvailableBorder,
      color: PMS.textMuted,
    };
  }
  if (status === "provisional") {
    return {
      backgroundColor: "#fffbeb",
      borderColor: "#f59e0b",
      color: "#92400e",
    };
  }
  if (status === "complementary") {
    return {
      backgroundColor: PMS.cellComplementary,
      borderColor: PMS.cellComplementaryBorder,
      color: "#713f12",
    };
  }
  if (status === "confirmed") {
    return {
      backgroundColor: PMS.cellInHouse,
      borderColor: "#008f63",
      color: "#ffffff",
    };
  }
  if (status === "cancelled") {
    return {
      backgroundColor: "#f1f5f9",
      borderColor: "#94a3b8",
      color: "#64748b",
    };
  }
  return { backgroundColor: "transparent", borderColor: "transparent" };
}

export const maintenanceCellClass =
  "cursor-not-allowed rounded-[5px] border";

export function formatBookingRef(bookingId: string) {
  const short = bookingId.replace(/^bk-?/i, "").slice(0, 4).toUpperCase();
  return `BK-${short}...`;
}

export function computeDayMetrics(rooms: Room[], bookings: Booking[], ymd: string) {
  let bookedRooms = 0;
  let maintenance = 0;
  for (const room of rooms) {
    if (room.status === "maintenance") {
      maintenance += 1;
      continue;
    }
    const dayBookings = bookingsOnRoomForDate(room.id, ymd, bookings);
    if (dayBookings.some((b) => BLOCKING.has(b.status))) bookedRooms += 1;
  }
  const total = rooms.length;
  const available = Math.max(0, total - bookedRooms - maintenance);
  const occupancy = total > 0 ? Math.round((bookedRooms / total) * 10000) / 100 : 0;
  const activeIds = new Set(
    bookings
      .filter(
        (b) =>
          OCCUPYING.has(b.status) && b.checkIn <= ymd && ymd < b.checkOut,
      )
      .map((b) => b.id),
  );
  return {
    bookedRooms,
    available,
    maintenance,
    occupancy,
    bookingCount: activeIds.size,
  };
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(d, diff);
}

export { BLOCKING as blockingBookingStatuses, OCCUPYING as occupyingBookingStatuses };