import type { AddOn, Booking, Room } from "@/lib/types";
import type { ReportContext } from "@/lib/reports";
import { revenueForBooking } from "@/lib/reports";

export type BookingsAdvancedFilters = {
  stayFromYmd: string;
  stayToYmd: string;
  categoryId: string;
  /** `__walkin__` = no travel agent */
  travelAgentId: string;
  roomId: string;
  statuses: Booking["status"][];
  minPax: number;
  outstandingOnly: boolean;
};

export const EMPTY_BOOKINGS_ADVANCED_FILTERS: BookingsAdvancedFilters = {
  stayFromYmd: "",
  stayToYmd: "",
  categoryId: "",
  travelAgentId: "",
  roomId: "",
  statuses: [],
  minPax: 0,
  outstandingOnly: false,
};

export function countActiveAdvancedFilters(filters: BookingsAdvancedFilters): number {
  let n = 0;
  if (filters.stayFromYmd || filters.stayToYmd) n += 1;
  if (filters.categoryId) n += 1;
  if (filters.travelAgentId) n += 1;
  if (filters.roomId) n += 1;
  if (filters.statuses.length > 0) n += 1;
  if (filters.minPax > 0) n += 1;
  if (filters.outstandingOnly) n += 1;
  return n;
}

/** Stay overlaps inclusive window; check-out is exclusive. */
function stayOverlapsRange(booking: Booking, fromYmd: string, toYmdInclusive: string): boolean {
  const from = fromYmd || "0000-01-01";
  const to = toYmdInclusive || "9999-12-31";
  return booking.checkIn <= to && booking.checkOut > from;
}

export type BookingAddOnChargeLine = {
  key: string;
  addOnId: string;
  quantity: number;
  unitPrice: number;
  serviceDate: string;
};

export function bookingAddOnChargeLines(
  booking: Booking,
  addOns: AddOn[],
): BookingAddOnChargeLine[] {
  const ids = booking.addOnIds ?? [];
  const counts = new Map<string, number>();
  for (const id of ids) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const lines: BookingAddOnChargeLine[] = [];
  for (const [addOnId, quantity] of counts) {
    const addOn = addOns.find((a) => a.id === addOnId);
    if (!addOn) continue;
    lines.push({
      key: addOnId,
      addOnId,
      quantity,
      unitPrice: addOn.price,
      serviceDate: booking.checkIn,
    });
  }
  return lines;
}

function addOnTotalForBooking(booking: Booking, addOns: AddOn[]): number {
  return bookingAddOnChargeLines(booking, addOns).reduce(
    (sum, line) => sum + line.quantity * line.unitPrice,
    0,
  );
}

export function matchesAdvancedFilters(
  booking: Booking,
  filters: BookingsAdvancedFilters,
  rooms: Room[],
  ctx: ReportContext,
  addOns: AddOn[],
): boolean {
  if (filters.stayFromYmd || filters.stayToYmd) {
    if (!stayOverlapsRange(booking, filters.stayFromYmd, filters.stayToYmd)) return false;
  }

  if (filters.roomId && booking.roomId !== filters.roomId) return false;

  if (filters.categoryId) {
    const room = rooms.find((r) => r.id === booking.roomId);
    if (!room || room.categoryId !== filters.categoryId) return false;
  }

  if (filters.travelAgentId === "__walkin__") {
    if (booking.travelAgentId) return false;
  } else if (filters.travelAgentId && booking.travelAgentId !== filters.travelAgentId) {
    return false;
  }

  if (filters.statuses.length > 0 && !filters.statuses.includes(booking.status)) {
    return false;
  }

  if (filters.minPax > 0 && (booking.pax ?? 1) < filters.minPax) return false;

  if (filters.outstandingOnly && bookingOutstanding(booking, ctx, addOns) <= 0) {
    return false;
  }

  return true;
}

export type BookingFilterId =
  | "all"
  | "group"
  | "arriving-today"
  | "in-house"
  | "reserved"
  | "checked-out"
  | "cancelled"
  | "no-show"
  | "outstanding";

export const BOOKING_FILTER_TABS: { id: BookingFilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "group", label: "Group Reservations" },
  { id: "arriving-today", label: "Arriving Today" },
  { id: "in-house", label: "In-House" },
  { id: "reserved", label: "Reserved" },
  { id: "checked-out", label: "Checked Out" },
  { id: "cancelled", label: "Cancelled" },
  { id: "no-show", label: "No Show" },
  { id: "outstanding", label: "Outstanding" },
];

export function bookingOutstanding(
  booking: Booking,
  ctx: ReportContext,
  addOns: AddOn[],
): number {
  if (booking.status === "cancelled" || booking.status === "complementary") return 0;
  if (booking.status === "checked-out") return 0;
  return revenueForBooking(booking, ctx) + addOnTotalForBooking(booking, addOns);
}

export function isArrivingToday(booking: Booking, todayYmd: string): boolean {
  if (booking.status === "cancelled" || booking.status === "checked-out") return false;
  return booking.checkIn === todayYmd;
}

export function isInHouse(booking: Booking, todayYmd: string): boolean {
  if (booking.status === "cancelled" || booking.status === "checked-out") return false;
  if (booking.checkIn > todayYmd || todayYmd >= booking.checkOut) return false;
  return (
    booking.status === "checked-in" ||
    booking.status === "confirmed" ||
    booking.status === "complementary" ||
    booking.status === "provisional"
  );
}

export function isReserved(booking: Booking, todayYmd: string): boolean {
  if (booking.status === "cancelled" || booking.status === "checked-out") return false;
  return (
    booking.status === "provisional" ||
    (booking.status === "confirmed" && booking.checkIn > todayYmd)
  );
}

export function isGroupReservation(booking: Booking): boolean {
  return (booking.pax ?? 1) > 1;
}

export function matchesBookingFilter(
  booking: Booking,
  filter: BookingFilterId,
  todayYmd: string,
  ctx: ReportContext,
  addOns: AddOn[],
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "group":
      return isGroupReservation(booking);
    case "arriving-today":
      return isArrivingToday(booking, todayYmd);
    case "in-house":
      return isInHouse(booking, todayYmd);
    case "reserved":
      return isReserved(booking, todayYmd);
    case "checked-out":
      return booking.status === "checked-out";
    case "cancelled":
      return booking.status === "cancelled";
    case "no-show":
      return false;
    case "outstanding":
      return bookingOutstanding(booking, ctx, addOns) > 0;
    default:
      return true;
  }
}

export function countForFilter(
  bookings: Booking[],
  filter: BookingFilterId,
  todayYmd: string,
  ctx: ReportContext,
  addOns: AddOn[],
): number {
  if (filter === "all") return bookings.length;
  return bookings.filter((b) => matchesBookingFilter(b, filter, todayYmd, ctx, addOns)).length;
}