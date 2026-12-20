"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/client/api-fetch";
import { addOnIdsFromQty } from "@/lib/bookings/types";
import {
  blockingBookingStatuses,
  toYmd,
} from "@/lib/availability-dates";
import type {
  ActivityLog,
  AddOn,
  AddOnBooking,
  AddOnChargeType,
  Booking,
  Room,
  MarketSegment,
  RateSeason,
  RoomCategory,
  SegmentRate,
  RoomStatus,
  AdminUser,
  TravelAgent,
} from "@/lib/types";

export type CreateAddOnBookingInput = {
  addOnId: string;
  bookingId?: string;
  guestName: string;
  serviceDate: string;
  quantity: number;
  notes?: string;
};

export type CreateBookingInput = {
  roomId: string;
  guestName: string;
  guestEmail: string;
  nationality?: string;
  remark?: string;
  pax: number;
  checkIn: string;
  checkOut: string;
  travelAgentId?: string;
  initialStatus: "provisional" | "confirmed" | "complementary";
  addOnLines?: { addOnId: string; quantity: number }[];
};

export type MutResult = { ok: true } | { ok: false; error: string };

export const EMPTY_ADD_ON_BOOKINGS: AddOnBooking[] = [];

type AppStatePayload = {
  categories?: RoomCategory[];
  rooms?: Room[];
  bookings?: Booking[];
  activityLogs?: ActivityLog[];
  travelAgents?: TravelAgent[];
  marketSegments?: MarketSegment[];
  segmentRates?: SegmentRate[];
  addOns?: AddOn[];
  adminUsers?: AdminUser[];
};

type DemoStore = {
  ready: boolean;
  reloadAppState: () => Promise<void>;
  categories: RoomCategory[];
  rooms: Room[];
  bookings: Booking[];
  activityLogs: ActivityLog[];
  createBooking: (input: CreateBookingInput) => Promise<MutResult>;
  confirmBooking: (bookingId: string) => Promise<MutResult>;
  cancelBooking: (bookingId: string) => Promise<MutResult>;
  checkoutBooking: (bookingId: string) => Promise<MutResult>;
  getActiveBookingForRoom: (roomId: string) => Booking | undefined;
  setRoomStatus: (roomId: string, status: RoomStatus) => Promise<void>;
  addCategory: (name: string, description: string, baseRate: number) => Promise<MutResult>;
  updateCategory: (
    id: string,
    name: string,
    description: string,
    baseRate: number,
  ) => Promise<MutResult>;
  deleteCategory: (id: string) => Promise<MutResult>;
  addRoom: (
    number: string,
    categoryId: string,
    floor: number,
    capacity: number,
    status?: RoomStatus,
  ) => Promise<MutResult>;
  updateRoom: (
    id: string,
    patch: Partial<Pick<Room, "number" | "categoryId" | "floor" | "capacity" | "status">>,
  ) => Promise<MutResult>;
  deleteRoom: (id: string) => Promise<MutResult>;
  getCategoryName: (categoryId: string) => string;
  getRoomNumber: (roomId: string) => string;
  getTravelAgentLabel: (agentId: string | undefined) => string;
  travelAgents: TravelAgent[];
  addTravelAgent: (
    agencyName: string,
    contactName: string,
    email: string,
    password: string,
    phone: string,
    marketSegmentId: string,
  ) => Promise<MutResult>;
  updateTravelAgent: (
    id: string,
    patch: Partial<
      Pick<
        TravelAgent,
        | "agencyName"
        | "contactName"
        | "email"
        | "password"
        | "phone"
        | "active"
        | "marketSegmentId"
      >
    >,
  ) => Promise<MutResult>;
  deleteTravelAgent: (id: string) => Promise<MutResult>;
  loginTravelAgent: (
    email: string,
    password: string,
  ) => Promise<{ ok: true; agent: TravelAgent } | { ok: false; error: string }>;
  marketSegments: MarketSegment[];
  addMarketSegment: (
    code: string,
    name: string,
    description: string,
  ) => Promise<MutResult>;
  updateMarketSegment: (
    id: string,
    patch: Partial<Pick<MarketSegment, "code" | "name" | "description" | "active">>,
  ) => Promise<MutResult>;
  deleteMarketSegment: (id: string) => Promise<MutResult>;
  getMarketSegmentLabel: (id: string) => string;
  segmentRates: SegmentRate[];
  addSegmentRate: (input: {
    marketSegmentId: string;
    season: RateSeason;
    validFrom: string;
    validTo: string;
    amount: number;
  }) => Promise<MutResult>;
  addSegmentRatesBatch: (
    marketSegmentId: string,
    items: {
      season: RateSeason;
      validFrom: string;
      validTo: string;
      amount: number;
    }[],
  ) => Promise<{ ok: true; count: number } | { ok: false; error: string }>;
  updateSegmentRate: (
    id: string,
    input: {
      marketSegmentId: string;
      season: RateSeason;
      validFrom: string;
      validTo: string;
      amount: number;
    },
  ) => Promise<MutResult>;
  deleteSegmentRate: (id: string) => Promise<MutResult>;
  addOns: AddOn[];
  addOnBookings: AddOnBooking[];
  addAddOn: (
    name: string,
    description: string,
    price: number,
    chargeType: AddOnChargeType,
    active?: boolean,
  ) => Promise<MutResult>;
  updateAddOn: (
    id: string,
    patch: Partial<Pick<AddOn, "name" | "description" | "price" | "chargeType" | "active">>,
  ) => Promise<MutResult>;
  deleteAddOn: (id: string) => Promise<MutResult>;
  getAddOnName: (id: string) => string;
  createAddOnBooking: (input: CreateAddOnBookingInput) => Promise<MutResult>;
  fulfillAddOnBooking: (id: string) => Promise<MutResult>;
  cancelAddOnBooking: (id: string) => Promise<MutResult>;
  adminUsers: AdminUser[];
  addAdminUser: (input: {
    name: string;
    email: string;
    password: string;
    active: boolean;
    fullAccess: boolean;
    pageIds: string[];
  }) => Promise<MutResult>;
  updateAdminUser: (
    id: string,
    patch: Partial<
      Pick<AdminUser, "name" | "email" | "password" | "active" | "fullAccess" | "pageIds">
    >,
  ) => Promise<MutResult>;
  deleteAdminUser: (id: string) => Promise<MutResult>;
  loginAdminUser: (
    email: string,
    password: string,
  ) => Promise<{ ok: true; user: AdminUser } | { ok: false; error: string }>;
};

const DemoStoreContext = createContext<DemoStore | null>(null);

const ACTIVE_BOOKING_STATUSES: Booking["status"][] = [
  "provisional",
  "confirmed",
  "complementary",
  "checked-in",
];

function normalizeBookingStatus(status: string): Booking["status"] {
  if (status === "pending") return "provisional";
  return status as Booking["status"];
}

function normalizeBookings(raw: Booking[]): Booking[] {
  return raw.map((b) => ({
    ...b,
    pax: typeof b.pax === "number" && b.pax > 0 ? b.pax : 1,
    status: normalizeBookingStatus(b.status),
    nationality: b.nationality?.trim() || undefined,
    remark: b.remark?.trim() || undefined,
    addOnIds: b.addOnIds ?? [],
  }));
}

function datesOverlap(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

function statusFromInitial(
  initialStatus: CreateBookingInput["initialStatus"],
  checkIn: string,
  checkOut: string,
): Booking["status"] {
  const today = toYmd(new Date());
  if (initialStatus === "confirmed") {
    return checkIn <= today && today < checkOut ? "checked-in" : "confirmed";
  }
  if (initialStatus === "complementary") return "complementary";
  return "provisional";
}

async function postJson(path: string, body: unknown): Promise<MutResult> {
  const res = await apiFetch<unknown>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

async function patchJson(path: string, body: unknown): Promise<MutResult> {
  const res = await apiFetch<unknown>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

async function deleteJson(path: string): Promise<MutResult> {
  const res = await apiFetch<unknown>(path, { method: "DELETE" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export function DemoStoreProvider({
  children,
  dataScope = "admin",
}: {
  children: ReactNode;
  dataScope?: "admin" | "agent";
}) {
  const [ready, setReady] = useState(false);
  const [categories, setCategories] = useState<RoomCategory[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [travelAgents, setTravelAgents] = useState<TravelAgent[]>([]);
  const [marketSegments, setMarketSegments] = useState<MarketSegment[]>([]);
  const [segmentRates, setSegmentRates] = useState<SegmentRate[]>([]);
  const [addOns, setAddOns] = useState<AddOn[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);

  const reloadAppState = useCallback(async () => {
    const path = dataScope === "agent" ? "/api/agent/inventory" : "/api/app-state";
    const res = await apiFetch<AppStatePayload>(path);
    if (!res.ok) return;

    const data = res.data;
    setCategories(data.categories ?? []);
    setRooms(data.rooms ?? []);
    setBookings(normalizeBookings(data.bookings ?? []));

    if (dataScope === "admin") {
      setActivityLogs(data.activityLogs ?? []);
      setTravelAgents(
        (data.travelAgents ?? []).map((a) => ({
          ...a,
          marketSegmentId: a.marketSegmentId || "",
        })),
      );
      setMarketSegments(data.marketSegments ?? []);
      setSegmentRates(data.segmentRates ?? []);
      setAddOns(data.addOns ?? []);
      setAdminUsers(data.adminUsers ?? []);
    }
  }, [dataScope]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await reloadAppState();
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadAppState]);

  const afterMutate = useCallback(
    async (result: MutResult): Promise<MutResult> => {
      if (!result.ok) return result;
      await reloadAppState();
      return result;
    },
    [reloadAppState],
  );

  const getCategoryName = useCallback(
    (categoryId: string) =>
      categories.find((c) => c.id === categoryId)?.name ?? "Unknown",
    [categories],
  );

  const getRoomNumber = useCallback(
    (roomId: string) => rooms.find((r) => r.id === roomId)?.number ?? "—",
    [rooms],
  );

  const getTravelAgentLabel = useCallback(
    (agentId: string | undefined) => {
      if (!agentId) return "Direct / walk-in";
      const agent = travelAgents.find((a) => a.id === agentId);
      return agent ? `${agent.agencyName} (${agent.contactName})` : "Unknown agent";
    },
    [travelAgents],
  );

  const getActiveBookingForRoom = useCallback(
    (roomId: string) =>
      bookings.find(
        (b) => b.roomId === roomId && ACTIVE_BOOKING_STATUSES.includes(b.status),
      ),
    [bookings],
  );

  const createBooking = useCallback(
    async (input: CreateBookingInput): Promise<MutResult> => {
      const room = rooms.find((r) => r.id === input.roomId);
      if (!room) return { ok: false, error: "Room not found." };
      if (room.status === "maintenance") {
        return { ok: false, error: "This room is under maintenance." };
      }
      if (!input.guestName.trim() || !input.checkIn || !input.checkOut) {
        return { ok: false, error: "Please fill in all required fields." };
      }
      if (!input.nationality?.trim()) {
        return { ok: false, error: "Please enter guest nationality." };
      }
      if (input.checkOut <= input.checkIn) {
        return { ok: false, error: "Check-out must be after check-in." };
      }
      const pax = Math.floor(Number(input.pax));
      if (!Number.isFinite(pax) || pax < 1) {
        return { ok: false, error: "Pax must be at least 1." };
      }
      if (pax > room.capacity) {
        return {
          ok: false,
          error: `This room fits up to ${room.capacity} guest${room.capacity === 1 ? "" : "s"}.`,
        };
      }

      const clash = bookings.some(
        (b) =>
          b.roomId === input.roomId &&
          blockingBookingStatuses.has(b.status) &&
          datesOverlap(input.checkIn, input.checkOut, b.checkIn, b.checkOut),
      );
      if (clash) {
        return { ok: false, error: "Those dates overlap an existing reservation." };
      }

      const agentId = input.travelAgentId?.trim() || undefined;
      if (agentId) {
        const agent = travelAgents.find((a) => a.id === agentId);
        if (!agent) return { ok: false, error: "Travel agent not found." };
        if (!agent.active) {
          return { ok: false, error: "This travel agent account is inactive." };
        }
      }

      const qtyMap: Record<string, number> = {};
      for (const line of input.addOnLines?.filter((l) => l.quantity > 0 && l.addOnId) ?? []) {
        qtyMap[line.addOnId] = line.quantity;
        const addOn = addOns.find((a) => a.id === line.addOnId);
        if (!addOn) return { ok: false, error: `Add-on not found (${line.addOnId}).` };
        if (!addOn.active) return { ok: false, error: `"${addOn.name}" is inactive.` };
      }

      const status = statusFromInitial(input.initialStatus, input.checkIn, input.checkOut);
      const addOnIds = addOnIdsFromQty(qtyMap);

      const result = await postJson("/api/bookings", {
        roomId: input.roomId,
        guestName: input.guestName.trim(),
        guestEmail: input.guestEmail.trim(),
        nationality: input.nationality?.trim() || undefined,
        remark: input.remark?.trim() || undefined,
        pax,
        travelAgentId: agentId,
        addOnIds,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        status,
      });
      return afterMutate(result);
    },
    [addOns, afterMutate, bookings, rooms, travelAgents],
  );

  const confirmBooking = useCallback(
    async (bookingId: string): Promise<MutResult> => {
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "Booking not found." };
      if (booking.status !== "provisional") {
        return { ok: false, error: "Only provisional bookings can be confirmed." };
      }
      const today = toYmd(new Date());
      const nextStatus: Booking["status"] =
        booking.checkIn <= today && today < booking.checkOut ? "checked-in" : "confirmed";
      const result = await patchJson(`/api/bookings/${bookingId}`, { status: nextStatus });
      return afterMutate(result);
    },
    [afterMutate, bookings],
  );

  const cancelBooking = useCallback(
    async (bookingId: string): Promise<MutResult> => {
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "Booking not found." };
      if (booking.status === "cancelled" || booking.status === "checked-out") {
        return { ok: false, error: "This booking is already closed." };
      }
      const result = await patchJson(`/api/bookings/${bookingId}`, { status: "cancelled" });
      return afterMutate(result);
    },
    [afterMutate, bookings],
  );

  const checkoutBooking = useCallback(
    async (bookingId: string): Promise<MutResult> => {
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "Booking not found." };
      if (booking.status !== "checked-in" && booking.status !== "confirmed") {
        return { ok: false, error: "Only confirmed in-house bookings can check out." };
      }
      const result = await patchJson(`/api/bookings/${bookingId}`, { status: "checked-out" });
      return afterMutate(result);
    },
    [afterMutate, bookings],
  );

  const setRoomStatus = useCallback(
    async (roomId: string, status: RoomStatus) => {
      const result = await patchJson(`/api/rooms/${roomId}`, { status });
      if (result.ok) await reloadAppState();
    },
    [reloadAppState],
  );

  const addCategory = useCallback(
    async (name: string, description: string, baseRate: number): Promise<MutResult> => {
      return afterMutate(
        await postJson("/api/categories", {
          name: name.trim(),
          description: description.trim(),
          baseRate,
        }),
      );
    },
    [afterMutate],
  );

  const updateCategory = useCallback(
    async (
      id: string,
      name: string,
      description: string,
      baseRate: number,
    ): Promise<MutResult> => {
      if (!name.trim()) return { ok: false, error: "Name is required." };
      return afterMutate(
        await patchJson(`/api/categories/${id}`, {
          name: name.trim(),
          description: description.trim(),
          baseRate,
        }),
      );
    },
    [afterMutate],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/categories/${id}`));
    },
    [afterMutate],
  );

  const addRoom = useCallback(
    async (
      number: string,
      categoryId: string,
      floor: number,
      capacity: number,
      status: RoomStatus = "available",
    ): Promise<MutResult> => {
      return afterMutate(
        await postJson("/api/rooms", {
          number: number.trim(),
          categoryId,
          floor,
          capacity,
          status,
        }),
      );
    },
    [afterMutate],
  );

  const updateRoom = useCallback(
    async (
      id: string,
      patch: Partial<Pick<Room, "number" | "categoryId" | "floor" | "capacity" | "status">>,
    ): Promise<MutResult> => {
      const body = { ...patch };
      if (body.number !== undefined) body.number = body.number.trim();
      return afterMutate(await patchJson(`/api/rooms/${id}`, body));
    },
    [afterMutate],
  );

  const deleteRoom = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/rooms/${id}`));
    },
    [afterMutate],
  );

  const travelAgentStub = useCallback(async (): Promise<MutResult> => {
    return { ok: false, error: "Manage travel agents from the Travel agents admin page." };
  }, []);

  const addTravelAgent = useCallback(
    async (
      _agencyName: string,
      _contactName: string,
      _email: string,
      _password: string,
      _phone: string,
      _marketSegmentId: string,
    ): Promise<MutResult> => travelAgentStub(),
    [travelAgentStub],
  );

  const updateTravelAgent = useCallback(
    async (
      _id: string,
      _patch: Partial<
        Pick<
          TravelAgent,
          | "agencyName"
          | "contactName"
          | "email"
          | "password"
          | "phone"
          | "active"
          | "marketSegmentId"
        >
      >,
    ): Promise<MutResult> => travelAgentStub(),
    [travelAgentStub],
  );

  const deleteTravelAgent = useCallback(
    async (_id: string): Promise<MutResult> => travelAgentStub(),
    [travelAgentStub],
  );

  const loginTravelAgent = useCallback(
    async (
      _email: string,
      _password: string,
    ): Promise<{ ok: true; agent: TravelAgent } | { ok: false; error: string }> => {
      return { ok: false, error: "Use agent sign-in page." };
    },
    [],
  );

  const addMarketSegment = useCallback(
    async (code: string, name: string, description: string): Promise<MutResult> => {
      return afterMutate(
        await postJson("/api/market-segments", {
          code,
          name,
          description,
        }),
      );
    },
    [afterMutate],
  );

  const updateMarketSegment = useCallback(
    async (
      id: string,
      patch: Partial<Pick<MarketSegment, "code" | "name" | "description" | "active">>,
    ): Promise<MutResult> => {
      return afterMutate(await patchJson(`/api/market-segments/${id}`, patch));
    },
    [afterMutate],
  );

  const deleteMarketSegment = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/market-segments/${id}`));
    },
    [afterMutate],
  );

  const getMarketSegmentLabel = useCallback(
    (id: string) => {
      const seg = marketSegments.find((s) => s.id === id);
      return seg ? `${seg.code} — ${seg.name}` : "Unknown segment";
    },
    [marketSegments],
  );

  const addSegmentRate = useCallback(
    async (input: {
      marketSegmentId: string;
      season: RateSeason;
      validFrom: string;
      validTo: string;
      amount: number;
    }): Promise<MutResult> => {
      return afterMutate(await postJson("/api/segment-rates", input));
    },
    [afterMutate],
  );

  const addSegmentRatesBatch = useCallback(
    async (
      marketSegmentId: string,
      items: {
        season: RateSeason;
        validFrom: string;
        validTo: string;
        amount: number;
      }[],
    ): Promise<{ ok: true; count: number } | { ok: false; error: string }> => {
      if (items.length === 0) {
        return { ok: false, error: "Add at least one date period." };
      }
      let count = 0;
      for (const item of items) {
        const res = await postJson("/api/segment-rates", {
          marketSegmentId,
          ...item,
          amount: Math.round(Number(item.amount)),
        });
        if (!res.ok) return res;
        count += 1;
      }
      await reloadAppState();
      return { ok: true, count };
    },
    [reloadAppState],
  );

  const updateSegmentRate = useCallback(
    async (
      id: string,
      input: {
        marketSegmentId: string;
        season: RateSeason;
        validFrom: string;
        validTo: string;
        amount: number;
      },
    ): Promise<MutResult> => {
      return afterMutate(await patchJson(`/api/segment-rates/${id}`, input));
    },
    [afterMutate],
  );

  const deleteSegmentRate = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/segment-rates/${id}`));
    },
    [afterMutate],
  );

  const getAddOnName = useCallback(
    (id: string) => addOns.find((a) => a.id === id)?.name ?? "—",
    [addOns],
  );

  const addAddOn = useCallback(
    async (
      name: string,
      description: string,
      price: number,
      chargeType: AddOnChargeType,
      active = true,
    ): Promise<MutResult> => {
      return afterMutate(
        await postJson("/api/add-ons", {
          name,
          description,
          price,
          chargeType,
          active,
        }),
      );
    },
    [afterMutate],
  );

  const updateAddOn = useCallback(
    async (
      id: string,
      patch: Partial<Pick<AddOn, "name" | "description" | "price" | "chargeType" | "active">>,
    ): Promise<MutResult> => {
      return afterMutate(await patchJson(`/api/add-ons/${id}`, patch));
    },
    [afterMutate],
  );

  const deleteAddOn = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/add-ons/${id}`));
    },
    [afterMutate],
  );

  const addOnBookingStub = useCallback(async (): Promise<MutResult> => {
    return { ok: false, error: "Add-ons are saved on the booking." };
  }, []);

  const createAddOnBooking = useCallback(
    async (_input: CreateAddOnBookingInput): Promise<MutResult> => addOnBookingStub(),
    [addOnBookingStub],
  );

  const fulfillAddOnBooking = useCallback(
    async (_id: string): Promise<MutResult> => addOnBookingStub(),
    [addOnBookingStub],
  );

  const cancelAddOnBooking = useCallback(
    async (_id: string): Promise<MutResult> => addOnBookingStub(),
    [addOnBookingStub],
  );

  const loginAdminUser = useCallback(
    async (
      _email: string,
      _password: string,
    ): Promise<{ ok: true; user: AdminUser } | { ok: false; error: string }> => {
      return { ok: false, error: "Use admin sign-in page." };
    },
    [],
  );

  const addAdminUser = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      active: boolean;
      fullAccess: boolean;
      pageIds: string[];
    }): Promise<MutResult> => {
      return afterMutate(await postJson("/api/admin-users", input));
    },
    [afterMutate],
  );

  const updateAdminUser = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<AdminUser, "name" | "email" | "password" | "active" | "fullAccess" | "pageIds">
      >,
    ): Promise<MutResult> => {
      return afterMutate(await patchJson(`/api/admin-users/${id}`, patch));
    },
    [afterMutate],
  );

  const deleteAdminUser = useCallback(
    async (id: string): Promise<MutResult> => {
      return afterMutate(await deleteJson(`/api/admin-users/${id}`));
    },
    [afterMutate],
  );

  const value = useMemo(
    () => ({
      ready,
      reloadAppState,
      categories,
      rooms,
      bookings,
      activityLogs,
      travelAgents,
      createBooking,
      confirmBooking,
      cancelBooking,
      checkoutBooking,
      getActiveBookingForRoom,
      setRoomStatus,
      addCategory,
      updateCategory,
      deleteCategory,
      addRoom,
      updateRoom,
      deleteRoom,
      getCategoryName,
      getRoomNumber,
      getTravelAgentLabel,
      addTravelAgent,
      updateTravelAgent,
      deleteTravelAgent,
      loginTravelAgent,
      marketSegments,
      addMarketSegment,
      updateMarketSegment,
      deleteMarketSegment,
      getMarketSegmentLabel,
      segmentRates,
      addSegmentRate,
      addSegmentRatesBatch,
      updateSegmentRate,
      deleteSegmentRate,
      addOns,
      addOnBookings: EMPTY_ADD_ON_BOOKINGS,
      addAddOn,
      updateAddOn,
      deleteAddOn,
      getAddOnName,
      createAddOnBooking,
      fulfillAddOnBooking,
      cancelAddOnBooking,
      adminUsers,
      addAdminUser,
      updateAdminUser,
      deleteAdminUser,
      loginAdminUser,
    }),
    [
      ready,
      reloadAppState,
      categories,
      rooms,
      bookings,
      activityLogs,
      travelAgents,
      marketSegments,
      addOns,
      adminUsers,
      addAdminUser,
      updateAdminUser,
      deleteAdminUser,
      loginAdminUser,
      createBooking,
      confirmBooking,
      cancelBooking,
      checkoutBooking,
      getActiveBookingForRoom,
      setRoomStatus,
      addCategory,
      updateCategory,
      deleteCategory,
      addRoom,
      updateRoom,
      deleteRoom,
      getCategoryName,
      getRoomNumber,
      getTravelAgentLabel,
      addTravelAgent,
      updateTravelAgent,
      deleteTravelAgent,
      loginTravelAgent,
      addMarketSegment,
      updateMarketSegment,
      deleteMarketSegment,
      getMarketSegmentLabel,
      segmentRates,
      addSegmentRate,
      addSegmentRatesBatch,
      updateSegmentRate,
      deleteSegmentRate,
      addAddOn,
      updateAddOn,
      deleteAddOn,
      getAddOnName,
      createAddOnBooking,
      fulfillAddOnBooking,
      cancelAddOnBooking,
    ],
  );

  return (
    <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
  );
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used within DemoStoreProvider");
  }
  return ctx;
}