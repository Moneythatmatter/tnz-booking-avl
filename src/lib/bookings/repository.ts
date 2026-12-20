import "server-only";

import { blockingBookingStatuses } from "@/lib/availability-dates";
import { bookingToInsertRow, rowToBooking, type RoomBookingAvlRow } from "@/lib/bookings/types";
import { getSupabaseAdmin } from "@/lib/supabase/admin-client";
import type { Booking } from "@/lib/types";

const COLUMNS =
  "id, room_id, guest_name, guest_email, nationality, remark, pax, travel_agent_id, add_on_ids, check_in, check_out, status, created_at" as const;

function datesOverlap(
  aIn: string,
  aOut: string,
  bIn: string,
  bOut: string,
): boolean {
  return aIn < bOut && bIn < aOut;
}

async function validateAddOnIds(
  addOnIds: string[] | undefined,
): Promise<{ ok: true; ids: string[] } | { ok: false; error: string }> {
  const ids = addOnIds?.filter((id) => id.length > 0) ?? [];
  if (ids.length === 0) return { ok: true, ids: [] };

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_addons")
    .select("id, name, active")
    .in("id", ids);
  if (error) return { ok: false, error: error.message };

  const byId = new Map((data ?? []).map((row) => [row.id as string, row]));
  for (const id of ids) {
    const addOn = byId.get(id);
    if (!addOn) return { ok: false, error: `Add-on not found (${id}).` };
    if (!addOn.active) {
      return { ok: false, error: `"${addOn.name as string}" is inactive.` };
    }
  }
  return { ok: true, ids };
}

async function assertNoBookingOverlap(input: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  excludeId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const blocking = [...blockingBookingStatuses];
  const { data, error } = await supabase
    .from("room_booking_avl")
    .select("id, check_in, check_out, status")
    .eq("room_id", input.roomId)
    .in("status", blocking);
  if (error) return { ok: false, error: error.message };

  const clash = (data ?? []).some(
    (row) =>
      row.id !== input.excludeId &&
      datesOverlap(
        input.checkIn,
        input.checkOut,
        row.check_in as string,
        row.check_out as string,
      ),
  );
  if (clash) {
    return { ok: false, error: "Those dates overlap an existing reservation." };
  }
  return { ok: true };
}

export async function listBookingsFromDb(): Promise<
  { ok: true; bookings: Booking[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("room_booking_avl")
    .select(COLUMNS)
    .order("check_in", { ascending: false });

  if (error) return { ok: false, error: error.message };
  const bookings = (data as RoomBookingAvlRow[]).map(rowToBooking);
  return { ok: true, bookings };
}

export async function createBookingInDb(
  input: Omit<Booking, "id" | "createdAt">,
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string }> {
  if (input.checkOut <= input.checkIn) {
    return { ok: false, error: "checkOut must be after checkIn." };
  }

  const overlap = await assertNoBookingOverlap({
    roomId: input.roomId,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
  });
  if (!overlap.ok) return overlap;

  const addOns = await validateAddOnIds(input.addOnIds);
  if (!addOns.ok) return addOns;

  const supabase = getSupabaseAdmin();
  const row = bookingToInsertRow({ ...input, addOnIds: addOns.ids });
  const { data, error } = await supabase.from("room_booking_avl").insert(row)
    .select(COLUMNS)
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, booking: rowToBooking(data as RoomBookingAvlRow) };
}

export async function updateBookingInDb(
  id: string,
  patch: Partial<Omit<Booking, "id" | "createdAt">>,
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const dbPatch: Record<string, unknown> = {};
  if (patch.roomId !== undefined) dbPatch.room_id = patch.roomId;
  if (patch.guestName !== undefined) dbPatch.guest_name = patch.guestName;
  if (patch.guestEmail !== undefined) dbPatch.guest_email = patch.guestEmail;
  if (patch.nationality !== undefined) dbPatch.nationality = patch.nationality ?? null;
  if (patch.remark !== undefined) dbPatch.remark = patch.remark ?? null;
  if (patch.pax !== undefined) dbPatch.pax = patch.pax;
  if (patch.travelAgentId !== undefined) dbPatch.travel_agent_id = patch.travelAgentId ?? null;
  if (patch.checkIn !== undefined) dbPatch.check_in = patch.checkIn;
  if (patch.checkOut !== undefined) dbPatch.check_out = patch.checkOut;
  if (patch.status !== undefined) dbPatch.status = patch.status;

  if (Object.keys(dbPatch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  if (patch.addOnIds !== undefined) {
    const addOns = await validateAddOnIds(patch.addOnIds);
    if (!addOns.ok) return addOns;
    dbPatch.add_on_ids = addOns.ids;
  }

  const { data: existing, error: loadErr } = await supabase
    .from("room_booking_avl")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (loadErr) return { ok: false, error: loadErr.message };
  if (!existing) return { ok: false, error: "Booking not found." };

  const current = rowToBooking(existing as RoomBookingAvlRow);
  const nextRoomId = patch.roomId ?? current.roomId;
  const nextCheckIn = patch.checkIn ?? current.checkIn;
  const nextCheckOut = patch.checkOut ?? current.checkOut;
  if (nextCheckOut <= nextCheckIn) {
    return { ok: false, error: "checkOut must be after checkIn." };
  }
  const overlap = await assertNoBookingOverlap({
    roomId: nextRoomId,
    checkIn: nextCheckIn,
    checkOut: nextCheckOut,
    excludeId: id,
  });
  if (!overlap.ok) return overlap;

  const { data, error } = await supabase
    .from("room_booking_avl")
    .update(dbPatch)
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Booking not found." };
  return { ok: true, booking: rowToBooking(data as RoomBookingAvlRow) };
}

export async function getBookingByIdInDb(
  id: string,
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("room_booking_avl")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Booking not found." };
  return { ok: true, booking: rowToBooking(data as RoomBookingAvlRow) };
}

export async function deleteBookingInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("room_booking_avl").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}