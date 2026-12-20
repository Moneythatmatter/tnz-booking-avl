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

function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.length > 0) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is string => typeof id === "string" && id.length > 0);
}

export type RoomCategoryRow = {
  id: string;
  name: string;
  description: string;
  base_rate: number | string;
  created_at: string;
};

export type RoomRow = {
  id: string;
  number: string;
  category_id: string;
  floor: number;
  capacity: number;
  status: RoomStatus;
  created_at: string;
};

export type MarketSegmentRow = {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
  created_at: string;
};

export type SegmentRateRow = {
  id: string;
  market_segment_id: string;
  season: RateSeason;
  valid_from: string;
  valid_to: string;
  amount: number | string;
  created_at: string;
};

export type AddOnRow = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  charge_type: AddOnChargeType;
  active: boolean;
  created_at: string;
};

export type ActivityLogRow = {
  id: string;
  action: string;
  detail: string;
  actor: string;
  created_at: string;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  active: boolean;
  full_access: boolean;
  page_ids: unknown;
  created_at: string;
};

export function rowToRoomCategory(row: RoomCategoryRow): RoomCategory {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    baseRate: asNumber(row.base_rate),
  };
}

export function rowToRoom(row: RoomRow): Room {
  return {
    id: row.id,
    number: row.number,
    categoryId: row.category_id,
    floor: row.floor,
    capacity: row.capacity,
    status: row.status,
  };
}

export function rowToMarketSegment(row: MarketSegmentRow): MarketSegment {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? "",
    active: row.active,
    createdAt: row.created_at,
  };
}

export function rowToSegmentRate(row: SegmentRateRow): SegmentRate {
  return {
    id: row.id,
    marketSegmentId: row.market_segment_id,
    season: row.season,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    amount: Math.round(asNumber(row.amount)),
    createdAt: row.created_at,
  };
}

export function rowToAddOn(row: AddOnRow): AddOn {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    price: Math.round(asNumber(row.price)),
    chargeType: row.charge_type,
    active: row.active,
    createdAt: row.created_at,
  };
}

export function rowToActivityLog(row: ActivityLogRow): ActivityLog {
  return {
    id: row.id,
    action: row.action,
    detail: row.detail ?? "",
    actor: row.actor ?? "system",
    createdAt: row.created_at,
  };
}

/** Never exposes password hash — `password` is always empty on reads. */
export function rowToAdminUser(row: AdminUserRow): AdminUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password: "",
    active: row.active,
    fullAccess: row.full_access,
    pageIds: parseStringArray(row.page_ids),
    createdAt: row.created_at,
  };
}