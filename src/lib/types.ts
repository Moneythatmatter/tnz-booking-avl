export type RoomStatus = "available" | "occupied" | "maintenance";

export type RoomCategory = {
  id: string;
  name: string;
  description: string;
  baseRate: number;
};

export type Room = {
  id: string;
  number: string;
  categoryId: string;
  floor: number;
  capacity: number;
  status: RoomStatus;
};

export type Booking = {
  id: string;
  roomId: string;
  guestName: string;
  guestEmail: string;
  /** Guest nationality (ISO-friendly label or free text). */
  nationality?: string;
  /** Internal notes — allergies, VIP, billing instructions, etc. */
  remark?: string;
  /** Guest count (passengers). */
  pax: number;
  /** Set when booked via a travel agent partner. */
  travelAgentId?: string;
  /** `tnx_addons.id` values selected for this stay (stored on the booking row). */
  addOnIds?: string[];
  checkIn: string;
  checkOut: string;
  status:
    | "provisional"
    | "confirmed"
    | "complementary"
    | "checked-in"
    | "checked-out"
    | "cancelled";
  createdAt: string;
};

export type MarketSegment = {
  id: string;
  /** Short code for reports (e.g. FIT, CORP). */
  code: string;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
};

/** Demand / season band for segment rates. */
export type RateSeason = "high" | "mid" | "low";

/** Nightly rate for a market segment over a calendar period. */
export type SegmentRate = {
  id: string;
  marketSegmentId: string;
  season: RateSeason;
  validFrom: string;
  validTo: string;
  /** Nightly rate in INR. */
  amount: number;
  createdAt: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  /** Demo only — not hashed */
  password: string;
  active: boolean;
  /** Bypass pageIds when true */
  fullAccess: boolean;
  pageIds: string[];
  createdAt: string;
};

export type TravelAgent = {
  id: string;
  agencyName: string;
  contactName: string;
  email: string;
  /** Demo only — not hashed; do not use in production. */
  password: string;
  phone: string;
  /** Pricing / reporting segment for this partner. */
  marketSegmentId: string;
  active: boolean;
  createdAt: string;
};

export type ActivityLog = {
  id: string;
  action: string;
  detail: string;
  actor: string;
  createdAt: string;
};

export type AddOnChargeType = "per_stay" | "per_night" | "per_person";

export type AddOn = {
  id: string;
  name: string;
  description: string;
  /** Price in INR for one unit (per charge type). */
  price: number;
  chargeType: AddOnChargeType;
  active: boolean;
  createdAt: string;
};

export type AddOnBookingStatus = "booked" | "fulfilled" | "cancelled";

export type AddOnBooking = {
  id: string;
  addOnId: string;
  /** Optional link to a room reservation. */
  bookingId?: string;
  guestName: string;
  serviceDate: string;
  quantity: number;
  /** Price per unit at time of booking. */
  unitPrice: number;
  status: AddOnBookingStatus;
  notes?: string;
  createdAt: string;
};