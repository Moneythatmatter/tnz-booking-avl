import "server-only";

import { randomUUID } from "crypto";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getSupabaseAdmin } from "@/lib/supabase/admin-client";
import type {
  ActivityLog,
  AddOn,
  AddOnChargeType,
  AdminUser,
  MarketSegment,
  RateSeason,
  Room,
  RoomCategory,
  RoomStatus,
  SegmentRate,
} from "@/lib/types";

import {
  rowToActivityLog,
  rowToAddOn,
  rowToAdminUser,
  rowToMarketSegment,
  rowToRoom,
  rowToRoomCategory,
  rowToSegmentRate,
  type ActivityLogRow,
  type AddOnRow,
  type AdminUserRow,
  type MarketSegmentRow,
  type RoomCategoryRow,
  type RoomRow,
  type SegmentRateRow,
} from "@/lib/db/mappers";

function normalizeSegmentCode(code: string) {
  return code.trim().toUpperCase();
}

function segmentRatePeriodOverlap(
  rates: SegmentRate[],
  segmentId: string,
  from: string,
  to: string,
  excludeId?: string,
): boolean {
  return rates.some(
    (r) =>
      r.id !== excludeId &&
      r.marketSegmentId === segmentId &&
      from <= r.validTo &&
      to >= r.validFrom,
  );
}

// ——— Room categories ———

export async function listCategoriesFromDb(): Promise<
  { ok: true; categories: RoomCategory[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_room_categories")
    .select("id, name, description, base_rate, created_at")
    .order("name", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    categories: (data as RoomCategoryRow[]).map(rowToRoomCategory),
  };
}

export async function createCategoryInDb(input: {
  name: string;
  description: string;
  baseRate: number;
}): Promise<{ ok: true; category: RoomCategory } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required." };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_room_categories")
    .insert({
      id: randomUUID(),
      name,
      description: input.description.trim(),
      base_rate: input.baseRate,
    })
    .select("id, name, description, base_rate, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, category: rowToRoomCategory(data as RoomCategoryRow) };
}

export async function updateCategoryInDb(
  id: string,
  patch: Partial<Pick<RoomCategory, "name" | "description" | "baseRate">>,
): Promise<{ ok: true; category: RoomCategory } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_room_categories")
    .select("id, name, description, base_rate, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Category not found." };

  if (patch.name !== undefined && !patch.name.trim()) {
    return { ok: false, error: "Name is required." };
  }

  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name.trim();
  if (patch.description !== undefined) dbPatch.description = patch.description.trim();
  if (patch.baseRate !== undefined) dbPatch.base_rate = patch.baseRate;

  if (Object.keys(dbPatch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  const { data, error } = await supabase
    .from("tnx_room_categories")
    .update(dbPatch)
    .eq("id", id)
    .select("id, name, description, base_rate, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, category: rowToRoomCategory(data as RoomCategoryRow) };
}

export async function deleteCategoryInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { count, error: roomErr } = await supabase
    .from("tnx_rooms")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);
  if (roomErr) return { ok: false, error: roomErr.message };
  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: "Remove or reassign rooms using this category before deleting.",
    };
  }
  const { error } = await supabase.from("tnx_room_categories").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ——— Rooms ———

export async function listRoomsFromDb(): Promise<
  { ok: true; rooms: Room[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_rooms")
    .select("id, number, category_id, floor, capacity, status, created_at")
    .order("number", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return { ok: true, rooms: (data as RoomRow[]).map(rowToRoom) };
}

export async function getRoomNumberFromDb(roomId: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("tnx_rooms")
    .select("number")
    .eq("id", roomId)
    .maybeSingle();
  return data?.number != null ? String(data.number) : null;
}

export async function createRoomInDb(input: {
  number: string;
  categoryId: string;
  floor: number;
  capacity: number;
  status?: RoomStatus;
}): Promise<{ ok: true; room: Room } | { ok: false; error: string }> {
  const number = input.number.trim();
  if (!number) return { ok: false, error: "Room number is required." };
  const supabase = getSupabaseAdmin();

  const { data: cat } = await supabase
    .from("tnx_room_categories")
    .select("id")
    .eq("id", input.categoryId)
    .maybeSingle();
  if (!cat) return { ok: false, error: "Select a valid category." };

  const { data: dupe } = await supabase
    .from("tnx_rooms")
    .select("id")
    .eq("number", number)
    .maybeSingle();
  if (dupe) return { ok: false, error: "Room number already exists." };

  const { data, error } = await supabase
    .from("tnx_rooms")
    .insert({
      id: randomUUID(),
      number,
      category_id: input.categoryId,
      floor: input.floor,
      capacity: input.capacity,
      status: input.status ?? "available",
    })
    .select("id, number, category_id, floor, capacity, status, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, room: rowToRoom(data as RoomRow) };
}

export async function updateRoomInDb(
  id: string,
  patch: Partial<Pick<Room, "number" | "categoryId" | "floor" | "capacity" | "status">>,
): Promise<{ ok: true; room: Room } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_rooms")
    .select("id, number, category_id, floor, capacity, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Room not found." };

  if (patch.number !== undefined) {
    const trimmed = patch.number.trim();
    if (!trimmed) return { ok: false, error: "Room number is required." };
    const { data: dupe } = await supabase
      .from("tnx_rooms")
      .select("id")
      .eq("number", trimmed)
      .neq("id", id)
      .maybeSingle();
    if (dupe) return { ok: false, error: "Room number already exists." };
  }

  if (patch.categoryId !== undefined) {
    const { data: cat } = await supabase
      .from("tnx_room_categories")
      .select("id")
      .eq("id", patch.categoryId)
      .maybeSingle();
    if (!cat) return { ok: false, error: "Invalid category." };
  }

  const dbPatch: Record<string, unknown> = {};
  if (patch.number !== undefined) dbPatch.number = patch.number.trim();
  if (patch.categoryId !== undefined) dbPatch.category_id = patch.categoryId;
  if (patch.floor !== undefined) dbPatch.floor = patch.floor;
  if (patch.capacity !== undefined) dbPatch.capacity = patch.capacity;
  if (patch.status !== undefined) dbPatch.status = patch.status;

  if (Object.keys(dbPatch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  const { data, error } = await supabase
    .from("tnx_rooms")
    .update(dbPatch)
    .eq("id", id)
    .select("id, number, category_id, floor, capacity, status, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, room: rowToRoom(data as RoomRow) };
}

export async function deleteRoomInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: room } = await supabase
    .from("tnx_rooms")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.status === "occupied") {
    return { ok: false, error: "Check out the guest before deleting this room." };
  }

  const blocking = ["provisional", "confirmed", "complementary", "checked-in"];
  const { count, error: bookErr } = await supabase
    .from("room_booking_avl")
    .select("id", { count: "exact", head: true })
    .eq("room_id", id)
    .in("status", blocking);
  if (bookErr) return { ok: false, error: bookErr.message };
  if ((count ?? 0) > 0) {
    return { ok: false, error: "Check out the guest before deleting this room." };
  }

  const { error } = await supabase.from("tnx_rooms").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ——— Market segments ———

export async function listMarketSegmentsFromDb(): Promise<
  { ok: true; marketSegments: MarketSegment[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_market_segments")
    .select("id, code, name, description, active, created_at")
    .order("code", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    marketSegments: (data as MarketSegmentRow[]).map(rowToMarketSegment),
  };
}

async function segmentCodeTaken(code: string, excludeId?: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  let q = supabase.from("tnx_market_segments").select("id").eq("code", code);
  if (excludeId) q = q.neq("id", excludeId);
  const { data } = await q.maybeSingle();
  return !!data;
}

export async function createMarketSegmentInDb(input: {
  code: string;
  name: string;
  description: string;
}): Promise<{ ok: true; marketSegment: MarketSegment } | { ok: false; error: string }> {
  const codeNorm = normalizeSegmentCode(input.code);
  const name = input.name.trim();
  if (!codeNorm || !name) {
    return { ok: false, error: "Code and name are required." };
  }
  if (await segmentCodeTaken(codeNorm)) {
    return { ok: false, error: `Segment code "${codeNorm}" is already in use.` };
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_market_segments")
    .insert({
      id: randomUUID(),
      code: codeNorm,
      name,
      description: input.description.trim(),
      active: true,
    })
    .select("id, code, name, description, active, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, marketSegment: rowToMarketSegment(data as MarketSegmentRow) };
}

export async function updateMarketSegmentInDb(
  id: string,
  patch: Partial<Pick<MarketSegment, "code" | "name" | "description" | "active">>,
): Promise<{ ok: true; marketSegment: MarketSegment } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_market_segments")
    .select("id, code, name, description, active, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Market segment not found." };

  const row = existing as MarketSegmentRow;
  const nextCode =
    patch.code !== undefined ? normalizeSegmentCode(patch.code) : row.code;
  if (!nextCode) return { ok: false, error: "Code is required." };
  const nextName = patch.name !== undefined ? patch.name.trim() : row.name;
  if (!nextName) return { ok: false, error: "Name is required." };
  if (await segmentCodeTaken(nextCode, id)) {
    return { ok: false, error: `Segment code "${nextCode}" is already in use.` };
  }

  const dbPatch: Record<string, unknown> = {
    code: nextCode,
    name: nextName,
  };
  if (patch.description !== undefined) dbPatch.description = patch.description.trim();
  if (patch.active !== undefined) dbPatch.active = patch.active;

  const { data, error } = await supabase
    .from("tnx_market_segments")
    .update(dbPatch)
    .eq("id", id)
    .select("id, code, name, description, active, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, marketSegment: rowToMarketSegment(data as MarketSegmentRow) };
}

export async function deleteMarketSegmentInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: seg } = await supabase
    .from("tnx_market_segments")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!seg) return { ok: false, error: "Market segment not found." };

  const { count, error: agentErr } = await supabase
    .from("tnx_travel_agent_auth")
    .select("tour_operator_id", { count: "exact", head: true })
    .eq("market_segment_id", id);
  if (agentErr) return { ok: false, error: agentErr.message };
  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: "Reassign travel agents using this segment before deleting.",
    };
  }

  const { error } = await supabase.from("tnx_market_segments").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ——— Segment rates ———

export async function listSegmentRatesFromDb(): Promise<
  { ok: true; segmentRates: SegmentRate[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_segment_rates")
    .select(
      "id, market_segment_id, season, valid_from, valid_to, amount, created_at",
    )
    .order("valid_from", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    segmentRates: (data as SegmentRateRow[]).map(rowToSegmentRate),
  };
}

async function validateSegmentRateInput(
  input: {
    marketSegmentId: string;
    season: RateSeason;
    validFrom: string;
    validTo: string;
    amount: number;
  },
  excludeId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: seg } = await supabase
    .from("tnx_market_segments")
    .select("id")
    .eq("id", input.marketSegmentId)
    .maybeSingle();
  if (!seg) return { ok: false, error: "Select a market segment." };
  if (!input.validFrom || !input.validTo) {
    return { ok: false, error: "Enter the rate period (from and to dates)." };
  }
  if (input.validTo < input.validFrom) {
    return { ok: false, error: "End date must be on or after start date." };
  }
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: "Enter a valid nightly rate." };
  }

  const listed = await listSegmentRatesFromDb();
  if (!listed.ok) return listed;
  if (
    segmentRatePeriodOverlap(
      listed.segmentRates,
      input.marketSegmentId,
      input.validFrom,
      input.validTo,
      excludeId,
    )
  ) {
    return {
      ok: false,
      error: "This segment already has a rate for overlapping dates.",
    };
  }
  return { ok: true };
}

export async function createSegmentRateInDb(input: {
  marketSegmentId: string;
  season: RateSeason;
  validFrom: string;
  validTo: string;
  amount: number;
}): Promise<{ ok: true; segmentRate: SegmentRate } | { ok: false; error: string }> {
  const check = await validateSegmentRateInput(input);
  if (!check.ok) return check;
  const amount = Math.round(Number(input.amount));
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_segment_rates")
    .insert({
      id: randomUUID(),
      market_segment_id: input.marketSegmentId,
      season: input.season,
      valid_from: input.validFrom,
      valid_to: input.validTo,
      amount,
    })
    .select(
      "id, market_segment_id, season, valid_from, valid_to, amount, created_at",
    )
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, segmentRate: rowToSegmentRate(data as SegmentRateRow) };
}

export async function updateSegmentRateInDb(
  id: string,
  patch: Partial<{
    marketSegmentId: string;
    season: RateSeason;
    validFrom: string;
    validTo: string;
    amount: number;
  }>,
): Promise<{ ok: true; segmentRate: SegmentRate } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_segment_rates")
    .select(
      "id, market_segment_id, season, valid_from, valid_to, amount, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Rate not found." };
  const row = existing as SegmentRateRow;
  const merged = {
    marketSegmentId: patch.marketSegmentId ?? row.market_segment_id,
    season: patch.season ?? row.season,
    validFrom: patch.validFrom ?? row.valid_from,
    validTo: patch.validTo ?? row.valid_to,
    amount: patch.amount !== undefined ? patch.amount : Math.round(Number(row.amount)),
  };
  const check = await validateSegmentRateInput(merged, id);
  if (!check.ok) return check;

  const { data, error } = await supabase
    .from("tnx_segment_rates")
    .update({
      market_segment_id: merged.marketSegmentId,
      season: merged.season,
      valid_from: merged.validFrom,
      valid_to: merged.validTo,
      amount: Math.round(merged.amount),
    })
    .eq("id", id)
    .select(
      "id, market_segment_id, season, valid_from, valid_to, amount, created_at",
    )
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, segmentRate: rowToSegmentRate(data as SegmentRateRow) };
}

export async function deleteSegmentRateInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("tnx_segment_rates").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ——— Add-ons ———

export async function listAddOnsFromDb(): Promise<
  { ok: true; addOns: AddOn[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_addons")
    .select("id, name, description, price, charge_type, active, created_at")
    .order("name", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return { ok: true, addOns: (data as AddOnRow[]).map(rowToAddOn) };
}

export async function createAddOnInDb(input: {
  name: string;
  description: string;
  price: number;
  chargeType: AddOnChargeType;
  active?: boolean;
}): Promise<{ ok: true; addOn: AddOn } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required." };
  const price = Math.round(Number(input.price));
  if (!Number.isFinite(price) || price < 0) {
    return { ok: false, error: "Enter a valid price." };
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_addons")
    .insert({
      id: randomUUID(),
      name,
      description: input.description.trim(),
      price,
      charge_type: input.chargeType,
      active: input.active ?? true,
    })
    .select("id, name, description, price, charge_type, active, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, addOn: rowToAddOn(data as AddOnRow) };
}

export async function updateAddOnInDb(
  id: string,
  patch: Partial<Pick<AddOn, "name" | "description" | "price" | "chargeType" | "active">>,
): Promise<{ ok: true; addOn: AddOn } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_addons")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Add-on not found." };

  if (patch.name !== undefined && !patch.name.trim()) {
    return { ok: false, error: "Name is required." };
  }
  if (patch.price !== undefined) {
    const price = Math.round(Number(patch.price));
    if (!Number.isFinite(price) || price < 0) {
      return { ok: false, error: "Enter a valid price." };
    }
  }

  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name.trim();
  if (patch.description !== undefined) dbPatch.description = patch.description.trim();
  if (patch.price !== undefined) dbPatch.price = Math.round(patch.price);
  if (patch.chargeType !== undefined) dbPatch.charge_type = patch.chargeType;
  if (patch.active !== undefined) dbPatch.active = patch.active;

  if (Object.keys(dbPatch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  const { data, error } = await supabase
    .from("tnx_addons")
    .update(dbPatch)
    .eq("id", id)
    .select("id, name, description, price, charge_type, active, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, addOn: rowToAddOn(data as AddOnRow) };
}

export async function deleteAddOnInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: item } = await supabase
    .from("tnx_addons")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!item) return { ok: false, error: "Add-on not found." };

  const { data: bookings } = await supabase
    .from("room_booking_avl")
    .select("id, add_on_ids, status");
  if (bookings) {
    const blocking = bookings.some(
      (b) =>
        b.status !== "cancelled" &&
        b.status !== "checked-out" &&
        Array.isArray(b.add_on_ids) &&
        (b.add_on_ids as string[]).includes(id),
    );
    if (blocking) {
      return {
        ok: false,
        error: "Remove this add-on from active room bookings before deleting.",
      };
    }
  }

  const { error } = await supabase.from("tnx_addons").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ——— Activity log (list + append) ———

export async function listActivityLogsFromDb(): Promise<
  { ok: true; activityLogs: ActivityLog[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_activity_log")
    .select("id, action, detail, actor, created_at")
    .order("created_at", { ascending: false });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    activityLogs: (data as ActivityLogRow[]).map(rowToActivityLog),
  };
}

export async function appendActivityLogInDb(input: {
  action: string;
  detail: string;
  actor?: string;
}): Promise<{ ok: true; activityLog: ActivityLog } | { ok: false; error: string }> {
  const action = input.action.trim();
  if (!action) return { ok: false, error: "Action is required." };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_activity_log")
    .insert({
      id: randomUUID(),
      action,
      detail: input.detail.trim(),
      actor: input.actor?.trim() || "system",
    })
    .select("id, action, detail, actor, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, activityLog: rowToActivityLog(data as ActivityLogRow) };
}

// ——— Admin users ———

export async function listAdminUsersFromDb(): Promise<
  { ok: true; adminUsers: AdminUser[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_admin_users")
    .select("id, name, email, password_hash, active, full_access, page_ids, created_at")
    .order("name", { ascending: true });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    adminUsers: (data as AdminUserRow[]).map(rowToAdminUser),
  };
}

export async function createAdminUserInDb(input: {
  name: string;
  email: string;
  password: string;
  active: boolean;
  fullAccess: boolean;
  pageIds: string[];
}): Promise<{ ok: true; adminUser: AdminUser } | { ok: false; error: string }> {
  const name = input.name.trim();
  const emailNorm = input.email.trim().toLowerCase();
  if (!name || !emailNorm || !input.password) {
    return { ok: false, error: "Name, email, and password are required." };
  }
  const passwordHash = await hashPassword(input.password);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_admin_users")
    .insert({
      id: randomUUID(),
      name,
      email: emailNorm,
      password_hash: passwordHash,
      active: input.active,
      full_access: input.fullAccess,
      page_ids: input.fullAccess ? [] : [...input.pageIds],
    })
    .select("id, name, email, password_hash, active, full_access, page_ids, created_at")
    .single();
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Email already in use." };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, adminUser: rowToAdminUser(data as AdminUserRow) };
}

export async function updateAdminUserInDb(
  id: string,
  patch: Partial<{
    name: string;
    email: string;
    password: string;
    active: boolean;
    fullAccess: boolean;
    pageIds: string[];
  }>,
): Promise<{ ok: true; adminUser: AdminUser } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("tnx_admin_users")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "User not found." };

  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name.trim();
  if (patch.email !== undefined) {
    const emailNorm = patch.email.trim().toLowerCase();
    if (!emailNorm) return { ok: false, error: "Email cannot be empty." };
    dbPatch.email = emailNorm;
  }
  if (patch.password !== undefined) {
    if (!patch.password) return { ok: false, error: "Password cannot be empty." };
    dbPatch.password_hash = await hashPassword(patch.password);
  }
  if (patch.active !== undefined) dbPatch.active = patch.active;
  if (patch.fullAccess !== undefined) {
    dbPatch.full_access = patch.fullAccess;
    if (patch.fullAccess) dbPatch.page_ids = [];
  }
  if (patch.pageIds !== undefined && patch.fullAccess !== true) {
    dbPatch.page_ids = [...patch.pageIds];
  }

  if (Object.keys(dbPatch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  const { data, error } = await supabase
    .from("tnx_admin_users")
    .update(dbPatch)
    .eq("id", id)
    .select("id, name, email, password_hash, active, full_access, page_ids, created_at")
    .single();
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Email already in use." };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, adminUser: rowToAdminUser(data as AdminUserRow) };
}

export async function deleteAdminUserInDb(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { data: user } = await supabase
    .from("tnx_admin_users")
    .select("id, full_access, active")
    .eq("id", id)
    .maybeSingle();
  if (!user) return { ok: false, error: "User not found." };

  if (user.full_access && user.active) {
    const { count, error: countErr } = await supabase
      .from("tnx_admin_users")
      .select("id", { count: "exact", head: true })
      .eq("full_access", true)
      .eq("active", true);
    if (countErr) return { ok: false, error: countErr.message };
    if ((count ?? 0) <= 1) {
      return { ok: false, error: "Keep at least one active full-access administrator." };
    }
  }

  const { error } = await supabase.from("tnx_admin_users").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function loginAdminWithPasswordInDb(
  email: string,
  password: string,
): Promise<
  | {
      ok: true;
      adminUserId: string;
      email: string;
      name: string;
      fullAccess: boolean;
      pageIds: string[];
    }
  | { ok: false; error: string }
> {
  const emailNorm = email.trim().toLowerCase();
  if (!emailNorm || !password) {
    return { ok: false, error: "Email and password required." };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_admin_users")
    .select("id, name, email, password_hash, active, full_access, page_ids")
    .eq("email", emailNorm)
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Invalid email or password." };
  }
  if (!data.active) {
    return { ok: false, error: "This account is disabled." };
  }

  const valid = await verifyPassword(password, data.password_hash as string);
  if (!valid) {
    return { ok: false, error: "Invalid email or password." };
  }

  const row = data as AdminUserRow;
  return {
    ok: true,
    adminUserId: row.id,
    email: row.email,
    name: row.name,
    fullAccess: row.full_access,
    pageIds: Array.isArray(row.page_ids)
      ? row.page_ids.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [],
  };
}