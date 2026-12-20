import {
  initialActivityLogs,
  initialAddOnBookings,
  initialAddOns,
  initialBookings,
  initialCategories,
  initialRooms,
  initialMarketSegments,
  initialSegmentRates,
  initialAdminUsers,
  initialTravelAgents,
} from "@/lib/mock-data";
import type {
  ActivityLog,
  AddOn,
  AddOnBooking,
  AdminUser,
  Booking,
  MarketSegment,
  Room,
  RoomCategory,
  SegmentRate,
  TravelAgent,
} from "@/lib/types";

const STORAGE_KEY = "tnx-demo-state";

export type DemoPersistedState = {
  categories: RoomCategory[];
  rooms: Room[];
  bookings: Booking[];
  activityLogs: ActivityLog[];
  travelAgents: TravelAgent[];
  marketSegments: MarketSegment[];
  segmentRates: SegmentRate[];
  addOns: AddOn[];
  addOnBookings: AddOnBooking[];
  adminUsers: AdminUser[];
};

export function loadDemoState(): DemoPersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoPersistedState;
    if (
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.rooms) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.activityLogs)
    ) {
      return null;
    }
    return {
      ...parsed,
      travelAgents: Array.isArray(parsed.travelAgents)
        ? parsed.travelAgents
        : initialTravelAgents,
      marketSegments: Array.isArray(parsed.marketSegments)
        ? parsed.marketSegments
        : initialMarketSegments,
      segmentRates: Array.isArray(parsed.segmentRates)
        ? parsed.segmentRates
        : initialSegmentRates,
      addOns: Array.isArray(parsed.addOns) ? parsed.addOns : initialAddOns,
      addOnBookings: Array.isArray(parsed.addOnBookings)
        ? parsed.addOnBookings
        : initialAddOnBookings,
      adminUsers: Array.isArray(parsed.adminUsers)
        ? parsed.adminUsers
        : initialAdminUsers,
    };
  } catch {
    return null;
  }
}

export function saveDemoState(state: DemoPersistedState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / private mode
  }
}

export function clearDemoState() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function defaultDemoState(): DemoPersistedState {
  return {
    categories: initialCategories,
    rooms: initialRooms,
    bookings: initialBookings,
    activityLogs: initialActivityLogs,
    travelAgents: initialTravelAgents,
    marketSegments: initialMarketSegments,
    segmentRates: initialSegmentRates,
    addOns: initialAddOns,
    addOnBookings: initialAddOnBookings,
    adminUsers: initialAdminUsers,
  };
}