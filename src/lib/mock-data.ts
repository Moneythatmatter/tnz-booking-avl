import type {
  ActivityLog,
  AddOn,
  AddOnBooking,
  AdminUser,
  Booking,
  MarketSegment,
  SegmentRate,
  Room,
  RoomCategory,
  TravelAgent,
} from "./types";

export const initialAdminUsers: AdminUser[] = [
  {
    id: "admin-1",
    name: "Super Admin",
    email: "admin@tnxhotels.com",
    password: "admin123",
    active: true,
    fullAccess: true,
    pageIds: [],
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "admin-2",
    name: "Front Desk",
    email: "frontdesk@tnxhotels.com",
    password: "desk123",
    active: true,
    fullAccess: false,
    pageIds: ["dashboard", "availability", "bookings", "add-ons"],
    createdAt: "2026-02-01T09:00:00Z",
  },
];

export const initialTravelAgents: TravelAgent[] = [
  {
    id: "agent-demo",
    agencyName: "Horizon Travels",
    contactName: "Meera Kapoor",
    email: "agent@horizon.com",
    password: "agent123",
    phone: "+91 98765 43210",
    marketSegmentId: "seg-ota",
    active: true,
    createdAt: "2026-01-15T08:00:00Z",
  },
];

export const initialCategories: RoomCategory[] = [
  {
    id: "cat-deluxe",
    name: "Deluxe",
    description: "Spacious rooms with city view and premium amenities.",
    baseRate: 4500,
  },
  {
    id: "cat-standard",
    name: "Standard",
    description: "Comfortable stay with essential facilities.",
    baseRate: 2800,
  },
  {
    id: "cat-suite",
    name: "Executive Suite",
    description: "Large suite with living area and workspace.",
    baseRate: 7200,
  },
];

export const initialRooms: Room[] = [
  {
    id: "room-101",
    number: "101",
    categoryId: "cat-standard",
    floor: 1,
    capacity: 2,
    status: "available",
  },
  {
    id: "room-102",
    number: "102",
    categoryId: "cat-standard",
    floor: 1,
    capacity: 2,
    status: "occupied",
  },
  {
    id: "room-201",
    number: "201",
    categoryId: "cat-deluxe",
    floor: 2,
    capacity: 3,
    status: "available",
  },
  {
    id: "room-202",
    number: "202",
    categoryId: "cat-deluxe",
    floor: 2,
    capacity: 3,
    status: "maintenance",
  },
  {
    id: "room-301",
    number: "301",
    categoryId: "cat-suite",
    floor: 3,
    capacity: 4,
    status: "available",
  },
  {
    id: "room-302",
    number: "302",
    categoryId: "cat-suite",
    floor: 3,
    capacity: 4,
    status: "available",
  },
];

export const initialBookings: Booking[] = [
  {
    id: "bk-1001",
    roomId: "room-102",
    guestName: "Priya Sharma",
    guestEmail: "priya@example.com",
    nationality: "Indian",
    remark: "Late check-in expected",
    pax: 2,
    checkIn: "2026-12-01",
    checkOut: "2026-12-04",
    status: "checked-in",
    createdAt: "2025-11-28T10:30:00Z",
  },
  {
    id: "bk-1002",
    roomId: "room-101",
    guestName: "Rahul Mehta",
    guestEmail: "rahul@example.com",
    pax: 1,
    checkIn: "2026-12-05",
    checkOut: "2026-12-08",
    status: "provisional",
    createdAt: "2026-12-02T09:00:00Z",
  },
  {
    id: "bk-1003",
    roomId: "room-301",
    guestName: "Cancelled Guest",
    guestEmail: "cancel@example.com",
    pax: 2,
    checkIn: "2026-12-06",
    checkOut: "2026-12-09",
    status: "cancelled",
    createdAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "bk-1004",
    roomId: "room-201",
    guestName: "Anita Rao",
    guestEmail: "anita@example.com",
    nationality: "Indian",
    pax: 3,
    checkIn: "2026-12-10",
    checkOut: "2026-12-13",
    status: "confirmed",
    createdAt: "2026-12-01T11:00:00Z",
  },
];

export const initialAddOns: AddOn[] = [
  {
    id: "addon-breakfast",
    name: "Breakfast buffet",
    description: "Full breakfast at the main restaurant.",
    price: 450,
    chargeType: "per_person",
    active: true,
    createdAt: "2026-01-05T08:00:00Z",
  },
  {
    id: "addon-airport",
    name: "Airport transfer",
    description: "One-way sedan pickup or drop-off.",
    price: 1200,
    chargeType: "per_stay",
    active: true,
    createdAt: "2026-01-05T08:00:00Z",
  },
  {
    id: "addon-spa",
    name: "Spa — 60 min",
    description: "Aromatherapy massage at the wellness centre.",
    price: 2500,
    chargeType: "per_person",
    active: true,
    createdAt: "2026-01-05T08:00:00Z",
  },
];

export const initialAddOnBookings: AddOnBooking[] = [
  {
    id: "aob-1001",
    addOnId: "addon-breakfast",
    bookingId: "bk-1001",
    guestName: "Priya Sharma",
    serviceDate: "2026-12-02",
    quantity: 2,
    unitPrice: 450,
    status: "fulfilled",
    notes: "Vegetarian only",
    createdAt: "2026-12-01T14:00:00Z",
  },
];

export const initialMarketSegments: MarketSegment[] = [
  {
    id: "seg-fit",
    code: "FIT",
    name: "Free independent traveller",
    description: "Direct retail bookings — website, walk-in, and phone.",
    active: true,
    createdAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "seg-corp",
    code: "CORP",
    name: "Corporate",
    description: "Negotiated rates for companies and long-stay contracts.",
    active: true,
    createdAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "seg-ota",
    code: "OTA",
    name: "Online travel agency",
    description: "Commission-based channels (Booking.com, MakeMyTrip, etc.).",
    active: true,
    createdAt: "2026-01-12T08:00:00Z",
  },
  {
    id: "seg-grp",
    code: "GRP",
    name: "Group / MICE",
    description: "Weddings, conferences, and tour series blocks.",
    active: true,
    createdAt: "2026-01-15T08:00:00Z",
  },
];

export const initialSegmentRates: SegmentRate[] = [
  {
    id: "rate-fit-high-dec",
    marketSegmentId: "seg-fit",
    season: "high",
    validFrom: "2026-12-20",
    validTo: "2027-01-02",
    amount: 4200,
    createdAt: "2026-11-01T08:00:00Z",
  },
  {
    id: "rate-fit-mid",
    marketSegmentId: "seg-fit",
    season: "mid",
    validFrom: "2026-12-01",
    validTo: "2026-12-19",
    amount: 3200,
    createdAt: "2026-11-01T08:00:00Z",
  },
  {
    id: "rate-corp-low",
    marketSegmentId: "seg-corp",
    season: "low",
    validFrom: "2026-06-01",
    validTo: "2026-08-31",
    amount: 2600,
    createdAt: "2026-10-01T08:00:00Z",
  },
  {
    id: "rate-ota-mid",
    marketSegmentId: "seg-ota",
    season: "mid",
    validFrom: "2026-12-01",
    validTo: "2026-12-31",
    amount: 3800,
    createdAt: "2026-10-15T08:00:00Z",
  },
];

export const initialActivityLogs: ActivityLog[] = [
  {
    id: "log-1",
    action: "Booking created",
    detail: "Room 102 booked for Priya Sharma",
    actor: "Admin",
    createdAt: "2025-11-28T10:30:00Z",
  },
  {
    id: "log-2",
    action: "Room status",
    detail: "Room 202 set to maintenance",
    actor: "Admin",
    createdAt: "2025-11-27T14:00:00Z",
  },
];