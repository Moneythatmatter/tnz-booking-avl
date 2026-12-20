import type { Booking } from "@/lib/types";

export type RoomBookingAvlRow = {
  id: string;
  room_id: string;
  guest_name: string;
  guest_email: string;
  nationality: string | null;
  remark: string | null;
  pax: number;
  travel_agent_id: string | null;
  add_on_ids: string[];
  check_in: string;
  check_out: string;
  status: Booking["status"];
  created_at: string;
};

function parseAddOnIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is string => typeof id === "string" && id.length > 0);
}

export function rowToBooking(row: RoomBookingAvlRow): Booking {
  return {
    id: row.id,
    roomId: row.room_id,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    nationality: row.nationality ?? undefined,
    remark: row.remark ?? undefined,
    pax: row.pax,
    travelAgentId: row.travel_agent_id ?? undefined,
    addOnIds: parseAddOnIds(row.add_on_ids),
    checkIn: row.check_in,
    checkOut: row.check_out,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function bookingToInsertRow(
  input: Omit<Booking, "id" | "createdAt">,
): Omit<RoomBookingAvlRow, "id" | "created_at"> {
  return {
    room_id: input.roomId,
    guest_name: input.guestName,
    guest_email: input.guestEmail,
    nationality: input.nationality ?? null,
    remark: input.remark ?? null,
    pax: input.pax,
    travel_agent_id: input.travelAgentId ?? null,
    add_on_ids: input.addOnIds ?? [],
    check_in: input.checkIn,
    check_out: input.checkOut,
    status: input.status,
  };
}

/** From booking form quantity map → id list (one id per selected add-on). */
export function addOnIdsFromQty(map: Record<string, number>): string[] {
  return Object.entries(map)
    .filter(([, qty]) => qty > 0)
    .map(([addOnId]) => addOnId);
}