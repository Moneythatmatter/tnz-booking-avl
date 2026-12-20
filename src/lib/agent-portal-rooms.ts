import { getDayCellStatus, toYmd } from "@/lib/availability-dates";
import type { Booking, Room } from "@/lib/types";

/** Rooms visible to travel agents (maintenance inventory is hidden). */
export function agentPortalRooms(rooms: Room[]): Room[] {
  return rooms.filter((r) => r.status !== "maintenance");
}

export function agentTodayInventory(rooms: Room[], bookings: Booking[], ymd = toYmd(new Date())) {
  const visible = agentPortalRooms(rooms);
  let availableToday = 0;
  let occupiedToday = 0;

  for (const room of visible) {
    const status = getDayCellStatus(room, ymd, bookings);
    if (status === "vacant") availableToday++;
    else if (status !== "maintenance") occupiedToday++;
  }

  return {
    totalVisible: visible.length,
    availableToday,
    occupiedToday,
    dateLabel: ymd,
  };
}