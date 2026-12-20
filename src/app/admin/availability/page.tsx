"use client";

import { Plus } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AvailabilityFiltersModal,
  type AvailabilityFiltersApply,
} from "@/components/admin/availability/availability-filters-modal";
import {
  AvailabilityBoard,
  AvailabilityToolbar,
} from "@/components/admin/availability/availability-board";
import { useDemoStore } from "@/components/providers/demo-store";
import { BookingStatusBadge, StatusBadge } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FloatingModal } from "@/components/ui/floating-modal";
import {
  addDays,
  buildDayRange,
  formatDayHeader,
  getDayCellStatus,
  parseYmd,
  toYmd,
  type DayCellStatus,
} from "@/lib/availability-dates";
import { bookingAddOnChargeLines } from "@/components/admin/bookings/booking-filters";
import { addOnLinesFromQty, CreateBookingForm } from "@/components/admin/create-booking-form";
import { quoteSegmentStay } from "@/lib/segment-rate-quote";

export default function RoomAvailabilityPage() {
  const {
    rooms,
    bookings,
    categories,
    getCategoryName,
    createBooking,
    confirmBooking,
    cancelBooking,
    getActiveBookingForRoom,
    checkoutBooking,
    travelAgents,
    segmentRates,
    getTravelAgentLabel,
    getMarketSegmentLabel,
    addOns,
    getAddOnName,
  } = useDemoStore();

  const [rangeStart, setRangeStart] = useState<Date | null>(null);
  const [dayCount, setDayCount] = useState(14);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryFilterId, setCategoryFilterId] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [nationality, setNationality] = useState("");
  const [remark, setRemark] = useState("");
  const [pax, setPax] = useState("1");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [travelAgentId, setTravelAgentId] = useState("");
  const [bookingStatus, setBookingStatus] = useState<
    "provisional" | "confirmed" | "complementary"
  >("provisional");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [detailRoomId, setDetailRoomId] = useState<string | null>(null);
  const [addOnQty, setAddOnQty] = useState<Record<string, number>>({});

  useEffect(() => {
    setRangeStart(parseYmd(toYmd(new Date())));
  }, []);

  const days = useMemo(
    () => (rangeStart ? buildDayRange(rangeStart, dayCount) : []),
    [rangeStart, dayCount],
  );

  const rangeLabel =
    days.length > 0
      ? `${formatDayHeader(days[0]).label} – ${formatDayHeader(days[days.length - 1]).label}`
      : "";

  const rangeFromYmd = rangeStart ? toYmd(rangeStart) : "";
  const rangeToYmd = days.length > 0 ? toYmd(days[days.length - 1]) : "";

  function applyRangeFrom(ymd: string) {
    if (!ymd) return;
    const nextStart = parseYmd(ymd);
    setRangeStart(nextStart);
    if (rangeToYmd && ymd <= rangeToYmd) {
      const count =
        Math.round(
          (parseYmd(rangeToYmd).getTime() - nextStart.getTime()) / 86_400_000,
        ) + 1;
      setDayCount(Math.min(90, Math.max(1, count)));
    }
  }

  function applyRangeTo(ymd: string) {
    if (!ymd || !rangeStart) return;
    const fromYmd = toYmd(rangeStart);
    if (ymd < fromYmd) {
      setDayCount(1);
      return;
    }
    const count =
      Math.round((parseYmd(ymd).getTime() - rangeStart.getTime()) / 86_400_000) + 1;
    setDayCount(Math.min(90, Math.max(1, count)));
  }

  function applyDayCountPreset(n: 14 | 30) {
    setDayCount(n);
  }

  function handleFiltersApply(values: AvailabilityFiltersApply) {
    setCategoryFilterId(values.categoryId);
    applyRangeFrom(values.fromYmd);
    applyRangeTo(values.toYmd);
  }

  const activeFilterCount = categoryFilterId ? 1 : 0;

  const initialDayPreset: 14 | 30 = dayCount >= 30 ? 30 : 14;

  const selectedRooms = useMemo(
    () =>
      selectedRoomIds
        .map((id) => rooms.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => !!r),
    [rooms, selectedRoomIds],
  );

  const selectedRoom = useMemo(() => {
    if (selectedRooms.length > 0) {
      const minCapacity = Math.min(...selectedRooms.map((r) => r.capacity));
      return { ...selectedRooms[0], capacity: minCapacity };
    }
    return rooms.find((r) => r.id === selectedRoomId) ?? null;
  }, [rooms, selectedRoomId, selectedRooms]);

  const selectedRoomNumbersLabel = useMemo(() => {
    if (selectedRooms.length === 0) {
      return selectedRoom ? `Room ${selectedRoom.number}` : "";
    }
    if (selectedRooms.length === 1) return `Room ${selectedRooms[0].number}`;
    return `Rooms ${selectedRooms.map((r) => r.number).join(", ")}`;
  }, [selectedRoom, selectedRooms]);

  const detailRoom = useMemo(
    () => rooms.find((r) => r.id === detailRoomId) ?? null,
    [rooms, detailRoomId],
  );

  const detailBooking = detailRoom
    ? getActiveBookingForRoom(detailRoom.id)
    : undefined;

  const detailAddOns = useMemo(() => {
    if (!detailBooking) return [];
    return bookingAddOnChargeLines(detailBooking, addOns);
  }, [addOns, detailBooking]);

  const bookingTravelAgents = useMemo(
    () =>
      [...travelAgents].sort((a, b) => a.agencyName.localeCompare(b.agencyName)),
    [travelAgents],
  );

  const activeAddOns = useMemo(() => addOns.filter((a) => a.active), [addOns]);

  function setAddOnQuantity(addOnId: string, quantity: number) {
    setAddOnQty((prev) => {
      if (quantity <= 0) {
        const next = { ...prev };
        delete next[addOnId];
        return next;
      }
      return { ...prev, [addOnId]: quantity };
    });
  }

  const selectedTravelAgent = useMemo(
    () => travelAgents.find((a) => a.id === travelAgentId),
    [travelAgentId, travelAgents],
  );

  const segmentStayQuote = useMemo(() => {
    if (!selectedTravelAgent || !checkIn || !checkOut) return null;
    if (!selectedTravelAgent.marketSegmentId.trim()) {
      return {
        ok: false as const,
        code: "missing_rates" as const,
        message:
          "This tour operator has no market segment. Set one under Travel agents to price this stay.",
      };
    }
    return quoteSegmentStay(
      segmentRates,
      selectedTravelAgent.marketSegmentId,
      checkIn,
      checkOut,
    );
  }, [checkIn, checkOut, segmentRates, selectedTravelAgent]);

  function shiftRange(delta: number) {
    setRangeStart((prev) => (prev ? addDays(prev, delta) : null));
  }

  function goToday() {
    setRangeStart(parseYmd(toYmd(new Date())));
  }

  function openBooking(
    roomIds: string[],
    checkInDate?: string,
    checkOutDate?: string,
  ) {
    const ids = roomIds.filter(Boolean);
    if (ids.length === 0) return;
    setDetailRoomId(null);
    setSelectedRoomIds(ids);
    setSelectedRoomId(ids[0]);
    setGuestName("");
    setGuestEmail("");
    setNationality("");
    setRemark("");
    setPax("1");
    setTravelAgentId("");
    const todayYmd = checkInDate ?? (rangeStart ? toYmd(rangeStart) : "");
    setCheckIn(todayYmd);
    if (checkOutDate) {
      setCheckOut(checkOutDate);
    } else if (checkInDate) {
      setCheckOut(toYmd(addDays(parseYmd(checkInDate), 1)));
    } else {
      setCheckOut("");
    }
    setBookingStatus("provisional");
    setAddOnQty({});
    setError(null);
    setSuccess(null);
  }

  const onVacantRangeSelect = useCallback(
    (roomIds: string[], checkIn: string, checkOut: string) => {
      openBooking(roomIds, checkIn, checkOut);
    },
    // openBooking uses rangeStart; keep modal dates in sync when grid range moves
    [rangeStart],
  );

  function closeBookingModal() {
    setSelectedRoomIds([]);
    setSelectedRoomId(null);
    setError(null);
    setSuccess(null);
  }

  useEffect(() => {
    if (!selectedRoomId && !detailRoomId) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeBookingModal();
        setDetailRoomId(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedRoomId, detailRoomId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const roomIds =
      selectedRoomIds.length > 0
        ? selectedRoomIds
        : selectedRoomId
          ? [selectedRoomId]
          : [];
    if (roomIds.length === 0) return;

    const payload = {
      guestName,
      guestEmail,
      nationality,
      remark: remark || undefined,
      pax: Number(pax),
      travelAgentId: travelAgentId || undefined,
      checkIn,
      checkOut,
      initialStatus: bookingStatus,
      addOnLines: addOnLinesFromQty(addOnQty),
    };

    for (const roomId of roomIds) {
      const result = await createBooking({ roomId, ...payload });
      if (!result.ok) {
        const room = rooms.find((r) => r.id === roomId);
        setError(
          roomIds.length > 1 && room
            ? `Room ${room.number}: ${result.error}`
            : result.error,
        );
        return;
      }
    }

    const statusLine =
      bookingStatus === "provisional"
        ? "Provisional booking"
        : bookingStatus === "complementary"
          ? "Complementary booking"
          : "Booking";
    setSuccess(
      roomIds.length > 1
        ? `${statusLine}s saved for ${roomIds.length} rooms.`
        : bookingStatus === "provisional"
          ? "Provisional booking saved."
          : bookingStatus === "complementary"
            ? "Complementary booking saved."
            : "Booking confirmed on the calendar.",
    );
    setTimeout(closeBookingModal, 1200);
  }

  function onCellClick(roomId: string, _ymd: string, status: DayCellStatus) {
    if (status === "maintenance" || status === "vacant") return;
    setDetailRoomId(roomId);
  }

  return (
    <>
      <main className="admin-main space-y-4 bg-slate-100/50 dark:bg-slate-950/50">
        <AvailabilityToolbar
          search={search}
          onSearchChange={setSearch}
          onOpenFilters={() => setFiltersOpen(true)}
          activeFilterCount={activeFilterCount}
        />

        <AvailabilityFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          categories={categories}
          initialFromYmd={rangeFromYmd}
          initialToYmd={rangeToYmd}
          initialCategoryId={categoryFilterId}
          initialDayPreset={initialDayPreset}
          onApply={handleFiltersApply}
        />

        {rangeStart ? (
          <AvailabilityBoard
            days={days}
            rooms={rooms}
            bookings={bookings}
            categories={categories}
            search={search}
            categoryFilterId={categoryFilterId}
            getCategoryName={getCategoryName}
            getActiveBookingForRoom={getActiveBookingForRoom}
            getTravelAgentLabel={getTravelAgentLabel}
            onCellClick={onCellClick}
            onVacantRangeSelect={onVacantRangeSelect}
            onPrev={() => shiftRange(dayCount >= 30 ? -dayCount : -7)}
            onNext={() => shiftRange(dayCount >= 30 ? dayCount : 7)}
            onToday={goToday}
            dayCount={dayCount}
            onDayCountChange={applyDayCountPreset}
            rangeFromYmd={rangeFromYmd}
            rangeToYmd={rangeToYmd}
            onRangeFromChange={applyRangeFrom}
            onRangeToChange={applyRangeTo}
            rangeLabel={rangeLabel}
          />
        ) : null}

        <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
          Drag across vacant cells to select rooms and nights (only fully vacant rooms in the
          rectangle are booked) · Amber = provisional · Green = confirmed · Yellow =
          complementary · Tap a coloured cell for confirm / cancel / check-out.
        </p>
      </main>

      <BottomSheet
        compact
        insetLeft="4.75rem"
        open={!!selectedRoom && selectedRoomIds.length > 0}
        onClose={closeBookingModal}
        title={
          selectedRoom
            ? `New reservation · ${selectedRoomNumbersLabel}`
            : "New reservation"
        }
        description="Fill in guest and booking details — totals update on the right."
        footer={
          <>
            <p className="mr-auto hidden text-xs text-slate-500 sm:block dark:text-slate-400">
              {selectedRoomNumbersLabel}
              {checkIn && checkOut ? ` · ${checkIn} → ${checkOut}` : ""}
              {selectedRooms.length > 1
                ? ` · ${selectedRooms.length} rooms (same guest & dates)`
                : ""}
            </p>
            <button type="button" onClick={closeBookingModal} className="btn-secondary h-9 px-3.5 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              form="availability-booking-form"
              disabled={!!success}
              className="btn-primary h-9 gap-1.5 px-3.5 text-sm disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {selectedRooms.length > 1 ? "Save bookings" : "Save booking"}
            </button>
          </>
        }
      >
        <CreateBookingForm
          formId="availability-booking-form"
          onSubmit={handleSubmit}
          error={error}
          success={success}
          guestName={guestName}
          onGuestNameChange={setGuestName}
          guestEmail={guestEmail}
          onGuestEmailChange={setGuestEmail}
          nationality={nationality}
          onNationalityChange={setNationality}
          remark={remark}
          onRemarkChange={setRemark}
          pax={pax}
          onPaxChange={setPax}
          room={selectedRoom}
          categoryName={
            selectedRoom ? getCategoryName(selectedRoom.categoryId) : ""
          }
          checkIn={checkIn}
          onCheckInChange={setCheckIn}
          checkOut={checkOut}
          onCheckOutChange={setCheckOut}
          travelAgentId={travelAgentId}
          onTravelAgentIdChange={setTravelAgentId}
          activeTravelAgents={bookingTravelAgents}
          getMarketSegmentLabel={getMarketSegmentLabel}
          bookingStatus={bookingStatus}
          onBookingStatusChange={setBookingStatus}
          agentSelected={!!selectedTravelAgent}
          segmentLabel={
            selectedTravelAgent
              ? getMarketSegmentLabel(selectedTravelAgent.marketSegmentId)
              : undefined
          }
          quote={segmentStayQuote}
          activeAddOns={activeAddOns}
          addOnQty={addOnQty}
          onAddOnQtyChange={setAddOnQuantity}
        />
      </BottomSheet>

      <FloatingModal
        open={!!detailRoom}
        onClose={() => setDetailRoomId(null)}
        title={detailRoom ? `Room ${detailRoom.number}` : "Room"}
        description="Current reservation on this room"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDetailRoomId(null)}
              className="btn-secondary h-10 px-4"
            >
              Close
            </button>
            {detailBooking?.status === "provisional" ? (
              <>
                <button
                  type="button"
                  className="btn-secondary h-10"
                  onClick={() => {
                    void cancelBooking(detailBooking.id).then((result) => {
                      if (!result.ok) window.alert(result.error);
                      else setDetailRoomId(null);
                    });
                  }}
                >
                  Cancel booking
                </button>
                <button
                  type="button"
                  className="btn-primary h-10"
                  onClick={() => {
                    void confirmBooking(detailBooking.id).then((result) => {
                      if (!result.ok) window.alert(result.error);
                      else setDetailRoomId(null);
                    });
                  }}
                >
                  Confirm
                </button>
              </>
            ) : null}
            {detailBooking &&
            (detailBooking.status === "confirmed" || detailBooking.status === "checked-in") ? (
              <>
                <button
                  type="button"
                  className="btn-secondary h-10"
                  onClick={() => {
                    void cancelBooking(detailBooking.id).then((result) => {
                      if (!result.ok) window.alert(result.error);
                      else setDetailRoomId(null);
                    });
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary h-10"
                  onClick={() => {
                    void checkoutBooking(detailBooking.id).then((result) => {
                      if (!result.ok) window.alert(result.error);
                      else setDetailRoomId(null);
                    });
                  }}
                >
                  Check out
                </button>
              </>
            ) : null}
          </>
        }
      >
        {detailRoom ? (
          <dl className="space-y-3 text-sm">
            <DetailRow label="Category" value={getCategoryName(detailRoom.categoryId)} />
            <DetailRow label="Floor" value={String(detailRoom.floor)} />
            <DetailRow label="Room status">
              <StatusBadge status={detailRoom.status} />
            </DetailRow>
            {detailBooking ? (
              <>
                <DetailRow label="Booking status">
                  <BookingStatusBadge status={detailBooking.status} />
                </DetailRow>
                <DetailRow label="Guest" value={detailBooking.guestName} />
                <DetailRow label="Nationality" value={detailBooking.nationality || "—"} />
                <DetailRow label="Pax" value={String(detailBooking.pax ?? 1)} />
                <DetailRow
                  label="Travel agent"
                  value={getTravelAgentLabel(detailBooking.travelAgentId)}
                />
                <DetailRow
                  label="Stay"
                  value={`${detailBooking.checkIn} → ${detailBooking.checkOut}`}
                />
                <DetailRow label="Email" value={detailBooking.guestEmail || "—"} />
                <DetailRow
                  label="Remark"
                  value={detailBooking.remark?.trim() ? detailBooking.remark : "—"}
                />
                <DetailRow label="Add-ons">
                  {detailAddOns.length === 0 ? (
                    <span className="text-slate-500">—</span>
                  ) : (
                    <ul className="space-y-1 text-right text-xs">
                      {detailAddOns.map((row) => (
                        <li key={row.key}>
                          {getAddOnName(row.addOnId)} × {row.quantity}
                          <span className="text-slate-400"> · {row.serviceDate}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </DetailRow>
              </>
            ) : (
              <p className="text-slate-500">No active booking linked to this room.</p>
            )}
          </dl>
        ) : null}
      </FloatingModal>
    </>
  );
}

function DetailRow({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 dark:border-slate-800">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900 dark:text-slate-100">{children ?? value}</dd>
    </div>
  );
}