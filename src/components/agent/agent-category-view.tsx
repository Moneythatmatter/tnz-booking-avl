"use client";

import { useMemo } from "react";
import { useDemoStore } from "@/components/providers/demo-store";
import { CATEGORY_DISPLAY_ORDER, roomBedLabel } from "@/lib/availability-theme";
import {
  cellStatusLabel,
  formatDayHeader,
  getDayCellStatus,
  getRoomRangeAvailability,
  parseYmd,
  type DayCellStatus,
  type RangeAvailability,
} from "@/lib/availability-dates";
import { agentPortalRooms } from "@/lib/agent-portal-rooms";
import { matchesSearch } from "@/lib/list-search";
import type { Booking, Room } from "@/lib/types";
import { BedDouble, CircleCheck, DoorOpen } from "lucide-react";

const rangeBadge: Record<RangeAvailability, string> = {
  available: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
  blocked: "bg-amber-100 text-amber-900 ring-amber-600/20",
  maintenance: "bg-red-100 text-red-900 ring-red-500/25",
};

const cellTone: Record<DayCellStatus, string> = {
  vacant: "bg-white ring-slate-200/90",
  provisional: "bg-amber-100 ring-amber-300/80",
  confirmed: "bg-emerald-500 ring-emerald-600",
  complementary: "bg-yellow-200 ring-yellow-500",
  cancelled: "bg-slate-100 ring-slate-300",
  maintenance: "bg-red-300 ring-red-400",
};

const rangeLabels: Record<RangeAvailability, string> = {
  available: "Free",
  blocked: "Booked",
  maintenance: "Maint.",
};

function RangeStatusBadge({ status }: { status: RangeAvailability }) {
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${rangeBadge[status]}`}
    >
      {rangeLabels[status]}
    </span>
  );
}

export function AgentCategoryView({
  checkIn,
  checkOut,
  nights,
  search = "",
}: {
  checkIn: string;
  checkOut: string;
  nights: string[];
  search?: string;
}) {
  const { ready, categories, rooms, bookings, getCategoryName } = useDemoStore();

  const portalRooms = useMemo(() => agentPortalRooms(rooms), [rooms]);

  const ordered = useMemo(() => {
    const order = new Map(CATEGORY_DISPLAY_ORDER.map((id, i) => [id, i]));
    return [...categories].sort(
      (a, b) => (order.get(a.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99) -
        (order.get(b.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99),
    );
  }, [categories]);

  const totals = useMemo(() => {
    if (!checkIn || !checkOut) {
      return { available: 0, blocked: 0, all: portalRooms.length };
    }
    let available = 0;
    let blocked = 0;
    for (const room of portalRooms) {
      const r = getRoomRangeAvailability(room, bookings, checkIn, checkOut);
      if (r === "available") available++;
      else if (r !== "maintenance") blocked++;
    }
    return { available, blocked, all: portalRooms.length };
  }, [portalRooms, bookings, checkIn, checkOut]);

  const rows = useMemo(() => {
    return ordered.flatMap((category) => {
      const categoryRooms = portalRooms
        .filter((r) => r.categoryId === category.id)
        .filter((room) =>
          matchesSearch(
            search,
            room.number,
            category.name,
            roomBedLabel(room),
            getCategoryName(room.categoryId),
          ),
        );
      if (categoryRooms.length === 0) return [];
      return [
        { type: "category" as const, id: category.id, name: category.name },
        ...categoryRooms.map((room) => ({
          type: "room" as const,
          room,
          categoryName: category.name,
        })),
      ];
    });
  }, [ordered, portalRooms, search, getCategoryName]);

  if (!ready) {
    return <p className="text-sm text-slate-500">Loading inventory…</p>;
  }

  const compactNights = nights.length > 21;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2 py-2 shadow-sm sm:flex sm:flex-wrap sm:gap-3 sm:px-4 sm:py-3 sm:text-sm dark:border-slate-800 dark:bg-slate-900">
        <SummaryPill icon={BedDouble} label="Rooms shown" value={totals.all} />
        <SummaryPill icon={CircleCheck} label="Free (range)" value={totals.available} tone="emerald" />
        <SummaryPill icon={DoorOpen} label="Booked (range)" value={totals.blocked} tone="amber" />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="max-h-[min(70vh,calc(100dvh-14rem))] overflow-auto sm:max-h-[calc(100vh-16rem)]">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-20 bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/95 dark:text-slate-400">
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="sticky left-0 z-30 min-w-[5.5rem] bg-slate-50 px-3 py-2.5 dark:bg-slate-800/95">
                  Room
                </th>
                <th className="min-w-[6rem] px-2 py-2.5">Category</th>
                <th className="min-w-[4.5rem] px-2 py-2.5">Stay</th>
                <th className="min-w-[8rem] px-2 py-2.5">Details</th>
                {nights.map((ymd) => {
                  const d = parseYmd(ymd);
                  return (
                    <th
                      key={ymd}
                      className={`min-w-[2.25rem] px-0.5 py-2 text-center font-medium normal-case ${
                        compactNights ? "text-[9px]" : "text-[10px]"
                      }`}
                    >
                      <span className="block tabular-nums">{d.getDate()}</span>
                      {!compactNights ? (
                        <span className="block text-[8px] font-normal text-slate-400">
                          {formatDayHeader(d).weekday.slice(0, 2)}
                        </span>
                      ) : null}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => {
                if (row.type === "category") {
                  return (
                    <tr key={`cat-${row.id}`} className="bg-indigo-50/70 dark:bg-indigo-950/25">
                      <td
                        colSpan={4 + nights.length}
                        className="sticky left-0 px-3 py-2 text-xs font-bold uppercase tracking-wide text-indigo-800 dark:text-indigo-300"
                      >
                        {row.name}
                      </td>
                    </tr>
                  );
                }
                const { room } = row;
                const rangeStatus = getRoomRangeAvailability(room, bookings, checkIn, checkOut);
                return (
                  <RoomSheetRow
                    key={room.id}
                    room={room}
                    categoryLabel={getCategoryName(room.categoryId)}
                    rangeStatus={rangeStatus}
                    nights={nights}
                    bookings={bookings}
                    compactNights={compactNights}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryPill({
  icon: Icon,
  label,
  value,
  tone = "slate",
}: {
  icon: typeof BedDouble;
  label: string;
  value: number;
  tone?: "emerald" | "amber" | "slate";
}) {
  const valueClass =
    tone === "emerald"
      ? "text-emerald-700"
      : tone === "amber"
        ? "text-amber-700"
        : "text-slate-900 dark:text-white";
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 rounded-lg bg-slate-50 px-1 py-1.5 text-[10px] leading-tight sm:inline-flex sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:py-1.5 sm:text-sm dark:bg-slate-800/60">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400 sm:h-4 sm:w-4" />
      <span className="max-w-full truncate text-center text-slate-500 sm:text-left">{label}</span>
      <span className={`font-bold tabular-nums ${valueClass}`}>{value}</span>
    </div>
  );
}

function RoomSheetRow({
  room,
  categoryLabel,
  rangeStatus,
  nights,
  bookings,
  compactNights,
}: {
  room: Room;
  categoryLabel: string;
  rangeStatus: RangeAvailability;
  nights: string[];
  bookings: Booking[];
  compactNights: boolean;
}) {
  return (
    <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
      <td className="sticky left-0 z-10 bg-white px-3 py-2 font-semibold text-slate-900 dark:bg-slate-900 dark:text-white">
        {room.number}
      </td>
      <td className="px-2 py-2 text-xs text-slate-600 dark:text-slate-300">{categoryLabel}</td>
      <td className="px-2 py-2">
        <RangeStatusBadge status={rangeStatus} />
      </td>
      <td className="px-2 py-2 text-xs text-slate-500">
        {roomBedLabel(room)} · F{room.floor}
      </td>
      {nights.map((ymd) => {
        const status = getDayCellStatus(room, ymd, bookings);
        return (
          <td key={ymd} className="px-0.5 py-2 text-center align-middle">
            <span
              title={`${ymd} · ${cellStatusLabel(status)}`}
              className={`mx-auto block rounded-sm ring-1 ${
                compactNights ? "h-3 w-3" : "h-4 w-4"
              } ${cellTone[status]}`}
            />
          </td>
        );
      })}
    </tr>
  );
}