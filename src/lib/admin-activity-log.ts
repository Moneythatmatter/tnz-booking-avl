import "server-only";

import { appendActivityLogInDb } from "@/lib/db/catalog-repository";
import type { Booking, Room } from "@/lib/types";

export async function recordAdminActivity(
  actor: string,
  action: string,
  detail: string,
): Promise<void> {
  const result = await appendActivityLogInDb({
    actor: actor.trim() || "Admin",
    action,
    detail,
  });
  if (!result.ok) {
    console.error("[activity-log]", result.error);
  }
}

export function bookingPatchLogAction(patch: Partial<Booking>): string {
  switch (patch.status) {
    case "confirmed":
      return "Booking confirmed";
    case "checked-in":
      return "Guest checked in";
    case "checked-out":
      return "Guest checked out";
    case "cancelled":
      return "Booking cancelled";
    case "complementary":
      return "Complementary booking";
    case "provisional":
      return "Booking updated";
    default:
      return "Booking updated";
  }
}

export function bookingLogDetail(roomNumber: string | null, booking: Booking): string {
  const room = roomNumber ? `Room ${roomNumber}` : "Room";
  return `${room} · ${booking.guestName} · ${booking.checkIn} → ${booking.checkOut}`;
}

export function roomLogDetail(
  room: Pick<Room, "number" | "status">,
  patch?: Partial<Pick<Room, "status">>,
): string {
  if (patch?.status !== undefined) {
    return `Room ${room.number} set to ${patch.status}`;
  }
  return `Room ${room.number}`;
}