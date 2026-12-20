"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Info, Layers, Search, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Booking, Room, RoomCategory } from "@/lib/types";
import {
  CATEGORY_DISPLAY_ORDER,
  PMS,
  roomBedLabel,
} from "@/lib/availability-theme";
import {
  cellBookedClass,
  cellStatusLabel,
  cellStatusStyle,
  checkoutAfterLastNight,
  computeDayMetrics,
  formatMonthYear,
  getBookingForRoomOnDate,
  getDayCellStatus,
  inclusiveYmdRange,
  isToday,
  isYmdWithinInclusive,
  maintenanceCellClass,
  nightsInStay,
  toYmd,
  type DayCellStatus,
} from "@/lib/availability-dates";

const summaryRowStyle = { backgroundColor: PMS.summaryBar, color: "#fff" };
const summaryBorder = { borderColor: PMS.summaryBarBorder };
/** Sticky date column — dates run vertically */
const DATE_COL =
  "sticky left-0 z-30 w-[5.25rem] min-w-[5.25rem] max-w-[5.25rem] bg-inherit";
const DATE_COL_BODY =
  "sticky left-0 z-10 w-[5.25rem] min-w-[5.25rem] max-w-[5.25rem] bg-inherit";
/** Room columns — rooms run horizontally (primary grid) */
const ROOM_HDR = "min-w-[9rem] w-[9rem] max-w-[9rem]";
const CELL_PAD = "px-2 py-2";
const BIG_CELL_LOOSE =
  "min-h-[4rem] w-full min-w-0 text-[11px] font-semibold transition flex items-center justify-center overflow-hidden";
const BOOKED_CELL_LOOSE =
  "min-h-[4rem] w-full min-w-0 justify-center gap-0.5 px-1 py-1.5 text-left leading-tight";
const BIG_CELL_COMPACT =
  "min-h-[1.75rem] w-full min-w-0 text-[9px] font-semibold transition flex items-center justify-center overflow-hidden";
const BOOKED_CELL_COMPACT =
  "min-h-[1.75rem] w-full min-w-0 justify-center gap-0 px-0.5 py-0.5 text-left leading-tight";
/** Compact day-summary strip on the right */
const METRIC_COL =
  "w-[2.35rem] min-w-[2.35rem] max-w-[2.35rem] px-0.5 py-0.5 text-center align-middle";
const METRIC_HDR =
  "text-[8px] font-bold uppercase leading-tight text-slate-600";

const AVAIL_CELL_SELECTOR = "[data-avail-cell]";

function availabilityCellAtPoint(
  x: number,
  y: number,
): { roomId: string; ymd: string } | null {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const cell = el.closest(AVAIL_CELL_SELECTOR) as HTMLElement | null;
  if (!cell) return null;
  const roomId = cell.dataset.roomId;
  const ymd = cell.dataset.ymd;
  if (!roomId || !ymd) return null;
  return { roomId, ymd };
}

type Props = {
  days: Date[];
  rooms: Room[];
  bookings: Booking[];
  categories: RoomCategory[];
  search: string;
  categoryFilterId?: string;
  getCategoryName: (id: string) => string;
  getActiveBookingForRoom: (roomId: string) => Booking | undefined;
  getTravelAgentLabel: (agentId: string | undefined) => string;
  onCellClick: (roomId: string, ymd: string, status: DayCellStatus) => void;
  onVacantRangeSelect: (roomIds: string[], checkIn: string, checkOut: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  dayCount: number;
  onDayCountChange: (n: 14 | 30) => void;
  rangeFromYmd: string;
  rangeToYmd: string;
  onRangeFromChange: (ymd: string) => void;
  onRangeToChange: (ymd: string) => void;
  rangeLabel: string;
};

export function AvailabilityBoard({
  days,
  rooms,
  bookings,
  categories,
  search,
  categoryFilterId = "",
  getCategoryName,
  getActiveBookingForRoom,
  getTravelAgentLabel,
  onCellClick,
  onVacantRangeSelect,
  onPrev,
  onNext,
  onToday,
  dayCount,
  onDayCountChange,
  rangeFromYmd,
  rangeToYmd,
  onRangeFromChange,
  onRangeToChange,
  rangeLabel,
}: Props) {
  const orderedCategories = useMemo(() => {
    const order = new Map(CATEGORY_DISPLAY_ORDER.map((id, i) => [id, i]));
    return [...categories].sort(
      (a, b) => (order.get(a.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99) -
        (order.get(b.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99),
    );
  }, [categories]);

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedCategories
      .filter((category) => !categoryFilterId || category.id === categoryFilterId)
      .map((category) => {
        const categoryRooms = rooms.filter((r) => {
          if (r.categoryId !== category.id) return false;
          if (!q) return true;
          const guest = getActiveBookingForRoom(r.id)?.guestName.toLowerCase() ?? "";
          return (
            r.number.toLowerCase().includes(q) ||
            category.name.toLowerCase().includes(q) ||
            guest.includes(q)
          );
        });
        return { category, rooms: categoryRooms };
      })
      .filter((g) => g.rooms.length > 0);
  }, [orderedCategories, rooms, search, categoryFilterId, getActiveBookingForRoom]);

  const monthLabel = days[0] ? formatMonthYear(days[0]) : rangeLabel;
  const compact = dayCount >= 30;
  const roomCol = compact ? "min-w-[6.75rem] w-[6.75rem] max-w-[6.75rem]" : ROOM_HDR;
  const cellPad = compact ? "px-0.5 py-0.5" : CELL_PAD;
  const bigCell = compact ? BIG_CELL_COMPACT : BIG_CELL_LOOSE;
  const bookedCell = compact ? BOOKED_CELL_COMPACT : BOOKED_CELL_LOOSE;
  const dateColBody = compact
    ? "sticky left-0 z-10 w-[3.75rem] min-w-[3.75rem] max-w-[3.75rem] bg-inherit"
    : DATE_COL_BODY;
  const dateColHdr = compact
    ? "sticky left-0 z-30 w-[3.75rem] min-w-[3.75rem] max-w-[3.75rem] bg-inherit"
    : DATE_COL;

  const columnRooms = useMemo(() => groups.flatMap((g) => g.rooms), [groups]);

  const roomIndexById = useMemo(() => {
    const map = new Map<string, number>();
    columnRooms.forEach((room, index) => map.set(room.id, index));
    return map;
  }, [columnRooms]);

  const [drag, setDrag] = useState<{
    anchorRoomId: string;
    anchorYmd: string;
    focusRoomId: string;
    focusYmd: string;
  } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  const resolveVacantSelection = useCallback(
    (state: NonNullable<typeof drag>) => {
      const anchorIdx = roomIndexById.get(state.anchorRoomId);
      const focusIdx = roomIndexById.get(state.focusRoomId);
      if (anchorIdx === undefined || focusIdx === undefined) return null;

      const roomFrom = Math.min(anchorIdx, focusIdx);
      const roomTo = Math.max(anchorIdx, focusIdx);
      const { from: nightFrom, to: nightTo } = inclusiveYmdRange(
        state.anchorYmd,
        state.focusYmd,
      );
      const checkIn = nightFrom;
      const checkOut = checkoutAfterLastNight(nightTo);
      const nights = nightsInStay(checkIn, checkOut);
      if (nights.length === 0) return null;

      const roomIds: string[] = [];
      for (let i = roomFrom; i <= roomTo; i++) {
        const room = columnRooms[i];
        if (!room) continue;
        const allVacant = nights.every(
          (ymd) => getDayCellStatus(room, ymd, bookings) === "vacant",
        );
        if (allVacant) roomIds.push(room.id);
      }
      if (roomIds.length === 0) return null;
      return { roomIds, checkIn, checkOut };
    },
    [roomIndexById, columnRooms, bookings],
  );

  useEffect(() => {
    function finishDrag() {
      const d = dragRef.current;
      if (!d) return;
      const resolved = resolveVacantSelection(d);
      if (resolved) {
        onVacantRangeSelect(resolved.roomIds, resolved.checkIn, resolved.checkOut);
      }
      setDrag(null);
    }
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    return () => {
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
    };
  }, [onVacantRangeSelect, resolveVacantSelection]);

  const isCellInSelection = useCallback(
    (roomId: string, ymd: string) => {
      if (!drag) return false;
      const anchorIdx = roomIndexById.get(drag.anchorRoomId);
      const focusIdx = roomIndexById.get(drag.focusRoomId);
      const roomIdx = roomIndexById.get(roomId);
      if (
        anchorIdx === undefined ||
        focusIdx === undefined ||
        roomIdx === undefined
      ) {
        return false;
      }
      const roomFrom = Math.min(anchorIdx, focusIdx);
      const roomTo = Math.max(anchorIdx, focusIdx);
      const { from, to } = inclusiveYmdRange(drag.anchorYmd, drag.focusYmd);
      if (roomIdx < roomFrom || roomIdx > roomTo) return false;
      if (!isYmdWithinInclusive(ymd, from, to)) return false;
      const room = columnRooms[roomIdx];
      if (!room) return false;
      return getDayCellStatus(room, ymd, bookings) === "vacant";
    },
    [drag, roomIndexById, columnRooms, bookings],
  );

  const beginVacantDrag = useCallback((roomId: string, ymd: string) => {
    setDrag({
      anchorRoomId: roomId,
      anchorYmd: ymd,
      focusRoomId: roomId,
      focusYmd: ymd,
    });
  }, []);

  const extendVacantDrag = useCallback((roomId: string, ymd: string) => {
    setDrag((prev) => {
      if (!prev) return prev;
      if (prev.focusRoomId === roomId && prev.focusYmd === ymd) return prev;
      return { ...prev, focusRoomId: roomId, focusYmd: ymd };
    });
  }, []);

  const extendVacantDragRef = useRef(extendVacantDrag);
  extendVacantDragRef.current = extendVacantDrag;

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      if (!dragRef.current) return;
      if ((e.buttons & 1) !== 1) return;
      const hit = availabilityCellAtPoint(e.clientX, e.clientY);
      if (hit) extendVacantDragRef.current(hit.roomId, hit.ymd);
    }
    window.addEventListener("pointermove", onPointerMove);
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-bold text-slate-900">
            TOTAL ROOMS <span className="text-slate-800">{rooms.length}</span>
          </p>
          <LegendBar />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onDayCountChange(14)}
              className="rounded px-3 py-1.5 font-semibold transition"
              style={
                dayCount <= 14
                  ? { backgroundColor: PMS.toggleActive, color: "#fff" }
                  : { color: PMS.textMuted }
              }
            >
              2 Weeks
            </button>
            <button
              type="button"
              onClick={() => onDayCountChange(30)}
              className="rounded px-3 py-1.5 font-semibold transition"
              style={
                dayCount >= 30
                  ? { backgroundColor: PMS.toggleActive, color: "#fff" }
                  : { color: PMS.textMuted }
              }
            >
              30 Days
            </button>
          </div>
          <RangeDateFilters
            rangeFromYmd={rangeFromYmd}
            rangeToYmd={rangeToYmd}
            onRangeFromChange={onRangeFromChange}
            onRangeToChange={onRangeToChange}
            rangeHint={monthLabel}
          />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onPrev}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onToday}
            className="rounded-md px-4 py-1.5 text-[11px] font-bold text-white shadow-sm"
            style={{ backgroundColor: PMS.todayGreen }}
          >
            Today
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-md">
        <BoardScroll compact={compact} rangeFromYmd={rangeFromYmd}>
          <table
            className={`min-w-full border-collapse text-left ${compact ? "text-xs" : "text-sm"} ${drag ? "select-none" : ""}`}
          >
            <thead className="sticky top-0 z-20 shadow-sm">
              <tr style={summaryRowStyle}>
                <th
                  className={`${dateColHdr} border-r px-1 py-1.5 text-left text-[9px] font-bold uppercase tracking-wide`}
                  style={{ ...summaryRowStyle, ...summaryBorder }}
                >
                  <span className="inline-flex items-center gap-1">
                    Category
                    <Info className="h-3 w-3 opacity-75" aria-hidden />
                  </span>
                </th>
                {groups.map(({ category, rooms: groupRooms }) => (
                  <th
                    key={category.id}
                    colSpan={groupRooms.length}
                    className="border-l px-1 py-2 text-center text-[10px] font-bold uppercase tracking-wide"
                    style={{ ...summaryRowStyle, ...summaryBorder }}
                  >
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <Layers className="h-3 w-3 opacity-80" aria-hidden />
                      {category.name}
                      <span className="rounded-full bg-white/20 px-1.5 py-px text-[9px]">
                        {groupRooms.length}
                      </span>
                    </span>
                  </th>
                ))}
                <th
                  colSpan={3}
                  className="border-l px-0.5 py-1 text-center text-[8px] font-bold uppercase leading-tight"
                  style={{ ...summaryRowStyle, ...summaryBorder }}
                >
                  Day
                  <br />
                  sum.
                </th>
              </tr>
              <tr style={{ backgroundColor: PMS.dateHeaderBg }}>
                <th
                  className={`${dateColHdr} border-r border-emerald-300 bg-emerald-50 px-0.5 py-1.5 text-center`}
                >
                  <GridTodayHeader compact={compact} />
                </th>
                {columnRooms.map((room) => {
                  const bed = roomBedLabel(room);
                  const activeBooking = getActiveBookingForRoom(room.id);
                  return (
                    <th
                      key={room.id}
                      className={`${roomCol} border-l border-slate-200/80 px-0.5 py-1 text-center`}
                    >
                      <p
                        className={`font-bold leading-tight text-slate-900 ${
                          compact ? "text-[10px]" : "text-[12px]"
                        }`}
                      >
                        {room.number}
                      </p>
                      <p className={`font-medium text-slate-600 ${compact ? "text-[8px]" : "text-[9px]"}`}>
                        {bed}
                      </p>
                      {activeBooking && !compact ? (
                        <p className="mt-0.5 truncate text-[8px] font-normal text-slate-500">
                          {activeBooking.guestName}
                        </p>
                      ) : null}
                    </th>
                  );
                })}
                <MetricHeader label="Mt" />
                <MetricHeader label="Bk" />
                <MetricHeader label="Av" />
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <DateRow
                  key={toYmd(day)}
                  day={day}
                  columnRooms={columnRooms}
                  bookings={bookings}
                  allRooms={rooms}
                  compact={compact}
                  roomCol={roomCol}
                  cellPad={cellPad}
                  bigCell={bigCell}
                  bookedCell={bookedCell}
                  dateColBody={dateColBody}
                  onCellClick={onCellClick}
                  isCellInSelection={isCellInSelection}
                  onVacantPointerDown={beginVacantDrag}
                  onVacantPointerEnter={extendVacantDrag}
                  getTravelAgentLabel={getTravelAgentLabel}
                />
              ))}
            </tbody>
          </table>
        </BoardScroll>
      </div>
    </form>
  );
}

function GridTodayHeader({ compact }: { compact: boolean }) {
  const [todayParts, setTodayParts] = useState<{
    dayNum: string;
    weekday: string;
  } | null>(null);

  useEffect(() => {
    const d = new Date();
    setTodayParts({
      dayNum: String(d.getDate()).padStart(2, "0"),
      weekday: d
        .toLocaleDateString("en-IN", { weekday: "short" })
        .slice(0, 2)
        .toUpperCase(),
    });
  }, []);

  if (!todayParts) {
    return <span className="text-[9px] font-bold uppercase text-slate-500">Date</span>;
  }

  return (
    <div className="leading-tight">
      <div
        className={`font-bold uppercase text-emerald-800 ${
          compact ? "text-[7px]" : "text-[8px]"
        }`}
      >
        Today
      </div>
      <div
        className={`font-bold text-emerald-950 ${compact ? "text-[11px]" : "text-[13px]"}`}
      >
        {todayParts.dayNum}
      </div>
      <div
        className={`font-semibold uppercase text-emerald-700 ${
          compact ? "text-[7px]" : "text-[9px]"
        }`}
      >
        {todayParts.weekday}
      </div>
    </div>
  );
}

const RANGE_DATE_INPUT =
  "h-8 min-w-0 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-800 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100";

function RangeDateFilters({
  rangeFromYmd,
  rangeToYmd,
  onRangeFromChange,
  onRangeToChange,
  rangeHint,
}: {
  rangeFromYmd: string;
  rangeToYmd: string;
  onRangeFromChange: (ymd: string) => void;
  onRangeToChange: (ymd: string) => void;
  rangeHint: string;
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1"
      title={rangeHint}
    >
      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
      <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        From
        <input
          type="date"
          value={rangeFromYmd}
          onChange={(e) => onRangeFromChange(e.target.value)}
          className={RANGE_DATE_INPUT}
          aria-label="Range from date"
        />
      </label>
      <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        To
        <input
          type="date"
          value={rangeToYmd}
          min={rangeFromYmd || undefined}
          onChange={(e) => onRangeToChange(e.target.value)}
          className={RANGE_DATE_INPUT}
          aria-label="Range to date"
        />
      </label>
    </div>
  );
}

function BoardScroll({
  children,
  compact,
  rangeFromYmd,
}: {
  children: React.ReactNode;
  compact?: boolean;
  rangeFromYmd: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (rangeFromYmd !== toYmd(new Date())) return;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [rangeFromYmd]);

  return (
    <div
      ref={scrollRef}
      className={
        compact
          ? "max-h-[calc(100vh-10.5rem)] overflow-auto overscroll-contain"
          : "overflow-auto"
      }
    >
      {children}
    </div>
  );
}

function MetricHeader({ label }: { label: string }) {
  return (
    <th className={`${METRIC_COL} border-l border-slate-200/80 bg-white ${METRIC_HDR}`}>
      {label}
    </th>
  );
}

function DateRow({
  day,
  columnRooms,
  bookings,
  allRooms,
  compact,
  roomCol,
  cellPad,
  bigCell,
  bookedCell,
  dateColBody,
  onCellClick,
  isCellInSelection,
  onVacantPointerDown,
  onVacantPointerEnter,
  getTravelAgentLabel,
}: {
  day: Date;
  columnRooms: Room[];
  bookings: Booking[];
  allRooms: Room[];
  compact: boolean;
  roomCol: string;
  cellPad: string;
  bigCell: string;
  bookedCell: string;
  dateColBody: string;
  onCellClick: (roomId: string, ymd: string, status: DayCellStatus) => void;
  isCellInSelection: (roomId: string, ymd: string) => boolean;
  onVacantPointerDown: (roomId: string, ymd: string) => void;
  onVacantPointerEnter: (roomId: string, ymd: string) => void;
  getTravelAgentLabel: (agentId: string | undefined) => string;
}) {
  const ymd = toYmd(day);
  const today = isToday(day);
  const weekday = day.toLocaleDateString("en-IN", { weekday: "short" });
  const dayNum = String(day.getDate()).padStart(2, "0");
  const metrics = computeDayMetrics(allRooms, bookings, ymd);
  const rowBg = today ? PMS.todayHighlight : PMS.rowBg;

  return (
    <tr className="border-t border-slate-200/60" style={{ backgroundColor: rowBg }}>
      <td
        className={`${dateColBody} border-r px-0.5 py-0.5 text-center ${
          today ? "border-emerald-300/80" : "border-slate-200/60"
        }`}
        style={{ backgroundColor: today ? PMS.todayDateColumn : rowBg }}
      >
        <div
          className={`font-bold leading-tight ${
            today ? "text-emerald-950" : "text-slate-900"
          } ${compact ? "text-[10px]" : "text-[12px]"}`}
        >
          {dayNum}
        </div>
        <div
          className={`font-semibold uppercase ${
            today ? "text-emerald-700" : "text-slate-600"
          } ${compact ? "text-[7px]" : "text-[9px]"}`}
        >
          {weekday.slice(0, 2)}
        </div>
      </td>
      {columnRooms.map((room) => {
        const cellStatus = getDayCellStatus(room, ymd, bookings);
        const booking = getBookingForRoomOnDate(room.id, ymd, bookings);
        const isMaint = cellStatus === "maintenance";
        const isEmpty = cellStatus === "vacant";
        const highlighted = isEmpty && isCellInSelection(room.id, ymd);
        let cellStyle = highlighted
          ? {
              ...cellStatusStyle("vacant"),
              backgroundColor: PMS.cellHover,
              borderColor: PMS.cellHoverBorder,
              boxShadow: `inset 0 0 0 2px ${PMS.toggleActive}`,
            }
          : cellStatusStyle(cellStatus);
        if (today && isEmpty && !highlighted) {
          cellStyle = {
            backgroundColor: PMS.todayCellVacant,
            borderColor: PMS.todayCellVacantBorder,
            color: "#065f46",
          };
        }

        return (
          <td
            key={room.id + ymd}
            className={`${roomCol} border-l border-slate-200/50 ${cellPad} align-middle`}
          >
            <button
              type="button"
              disabled={isMaint}
              onClick={() => {
                if (!isEmpty) onCellClick(room.id, ymd, cellStatus);
              }}
              data-avail-cell=""
              data-room-id={room.id}
              data-ymd={ymd}
              data-avail-vacant={isEmpty ? "true" : undefined}
              onPointerDown={(e) => {
                if (!isEmpty || e.button !== 0) return;
                e.preventDefault();
                onVacantPointerDown(room.id, ymd);
              }}
              onPointerEnter={(e) => {
                if ((e.buttons & 1) === 1) {
                  onVacantPointerEnter(room.id, ymd);
                }
              }}
              title={
                booking
                  ? bookingCellTooltip(booking, getTravelAgentLabel)
                  : isEmpty
                    ? "Drag to select nights and rooms (vacant cells only)"
                    : cellStatusLabel(cellStatus)
              }
              aria-label={`${room.number} ${ymd} · ${cellStatusLabel(cellStatus)}`}
              className={`touch-none ${
                booking && !isEmpty
                  ? `${bookedCell} flex flex-col ${cellBookedClass} cursor-pointer rounded-sm border hover:brightness-[0.98]`
                  : `${bigCell} ${
                      isMaint
                        ? `${maintenanceCellClass} rounded-sm border`
                        : `${cellBookedClass} cursor-pointer rounded-sm border hover:brightness-[0.98]`
                    }`
              }`}
              style={cellStyle}
            >
              {booking && !isEmpty ? (
                <BookingCellContent
                  booking={booking}
                  compact={compact}
                  getTravelAgentLabel={getTravelAgentLabel}
                />
              ) : (
                <span className="sr-only">{cellStatusLabel(cellStatus)}</span>
              )}
            </button>
          </td>
        );
      })}
      <td
        className={`${METRIC_COL} border-l border-slate-200/50 font-semibold text-slate-700 ${
          compact ? "text-[8px]" : "text-[10px]"
        }`}
      >
        {metrics.maintenance}
      </td>
      <td
        className={`${METRIC_COL} border-l border-slate-200/50 font-semibold text-slate-800 ${
          compact ? "text-[8px]" : "text-[10px]"
        }`}
      >
        {metrics.bookingCount}
      </td>
      <td className={`${METRIC_COL} border-l border-slate-200/50`}>
        <span
          className={`inline-flex items-center justify-center rounded-full px-0.5 font-bold leading-none text-white ${
            compact ? "h-4 min-w-[1rem] text-[8px]" : "h-5 min-w-[1.25rem] text-[9px]"
          }`}
          style={{ backgroundColor: PMS.footerAvailBadge }}
        >
          {metrics.available}
        </span>
      </td>
    </tr>
  );
}

function bookingAgencyShort(
  agentId: string | undefined,
  getTravelAgentLabel: (agentId: string | undefined) => string,
): string {
  if (!agentId) return "Walk-in";
  const full = getTravelAgentLabel(agentId);
  return full.split(" (")[0] || full;
}

function bookingGuestPaxLine(booking: Booking): string {
  return `${booking.guestName} (${booking.pax} Pax)`;
}

function bookingCellTooltip(
  booking: Booking,
  getTravelAgentLabel: (agentId: string | undefined) => string,
): string {
  const agent = booking.travelAgentId
    ? getTravelAgentLabel(booking.travelAgentId)
    : "Direct / walk-in";
  return [
    bookingGuestPaxLine(booking),
    agent,
    `${booking.checkIn} → ${booking.checkOut}`,
  ].join(" · ");
}

function BookingCellContent({
  booking,
  compact,
  getTravelAgentLabel,
}: {
  booking: Booking;
  compact: boolean;
  getTravelAgentLabel: (agentId: string | undefined) => string;
}) {
  const agentLine = bookingAgencyShort(booking.travelAgentId, getTravelAgentLabel);
  if (compact) {
    return (
      <span className="w-full min-w-0 truncate text-[8px] font-semibold leading-none">
        {booking.guestName}
      </span>
    );
  }
  return (
    <span className="flex w-full min-w-0 flex-col overflow-hidden text-left">
      <span className="truncate font-semibold leading-snug">{bookingGuestPaxLine(booking)}</span>
      <span className="truncate text-[10px] font-medium leading-snug opacity-90">{agentLine}</span>
    </span>
  );
}

function LegendBar() {
  const items: { label: string; swatch: React.ReactNode }[] = [
    {
      label: "Vacant",
      swatch: (
        <span
          className="h-3 w-5 rounded-sm border"
          style={{
            backgroundColor: PMS.cellAvailable,
            borderColor: PMS.cellAvailableBorder,
          }}
        />
      ),
    },
    {
      label: "Provisional",
      swatch: (
        <span className="h-3 w-5 rounded-sm border border-amber-500 bg-amber-50" />
      ),
    },
    {
      label: "Confirmed",
      swatch: (
        <span
          className="h-3 w-5 rounded-sm border border-[#008f63]"
          style={{ backgroundColor: PMS.cellInHouse }}
        />
      ),
    },
    {
      label: "Complementary",
      swatch: (
        <span
          className="h-3 w-5 rounded-sm border"
          style={{
            backgroundColor: PMS.cellComplementary,
            borderColor: PMS.cellComplementaryBorder,
          }}
        />
      ),
    },
    {
      label: "Maintenance",
      swatch: (
        <span
          className="h-3 w-5 rounded-sm border"
          style={{
            backgroundColor: PMS.cellMaintenance,
            borderColor: PMS.cellMaintenanceBorder,
          }}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-slate-700"
        >
          {item.swatch}
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function AvailabilityToolbar({
  search,
  onSearchChange,
  onOpenFilters,
  activeFilterCount = 0,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  onOpenFilters: () => void;
  activeFilterCount?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="shrink-0 text-lg font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
        Room availability
      </h1>
      <div className="flex min-w-0 max-w-md flex-1 items-center justify-end gap-2">
        <label className="relative flex h-9 min-w-0 flex-1 items-center sm:h-10 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search room, type, guest…"
            className="h-full w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
        <button
          type="button"
          onClick={onOpenFilters}
          aria-label="Filters"
          title="Filters"
          className="btn-secondary btn-header relative inline-flex h-9 w-9 shrink-0 items-center justify-center !p-0 text-slate-600 dark:text-slate-300 sm:h-10 sm:w-10"
        >
          <SlidersHorizontal className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={2} aria-hidden />
          {activeFilterCount > 0 ? (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      </div>
    </div>
  );
}