"use client";

import { useMemo } from "react";
import { useDemoStore } from "@/components/providers/demo-store";
import { CATEGORY_DISPLAY_ORDER } from "@/lib/availability-theme";
import { matchesSearch } from "@/lib/list-search";
import { agentPortalRooms } from "@/lib/agent-portal-rooms";
import {
  cellStatusLabel,
  formatDayHeader,
  getDayCellStatus,
  parseYmd,
  toYmd,
  type DayCellStatus,
} from "@/lib/availability-dates";

const cellFill: Record<DayCellStatus, string> = {
  vacant: "bg-white text-slate-400",
  provisional: "bg-amber-100 text-amber-950",
  confirmed: "bg-emerald-500 text-white",
  complementary: "bg-yellow-200 text-yellow-950",
  cancelled: "bg-slate-200 text-slate-500 line-through",
  maintenance: "bg-red-300 text-red-950",
};

type Props = {
  checkIn: string;
  checkOut: string;
  search?: string;
};

export function AgentSpreadsheetGrid({ checkIn, checkOut, search = "" }: Props) {
  const { ready, rooms, bookings, categories, getCategoryName } = useDemoStore();

  const portalRooms = useMemo(() => agentPortalRooms(rooms), [rooms]);

  const days = useMemo(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return [];
    const list: string[] = [];
    let cursor = parseYmd(checkIn);
    const end = parseYmd(checkOut);
    while (toYmd(cursor) < toYmd(end)) {
      list.push(toYmd(cursor));
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }
    return list;
  }, [checkIn, checkOut]);

  const groups = useMemo(() => {
    const order = new Map(CATEGORY_DISPLAY_ORDER.map((id, i) => [id, i]));
    return [...categories]
      .sort(
        (a, b) => (order.get(a.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99) -
          (order.get(b.id as (typeof CATEGORY_DISPLAY_ORDER)[number]) ?? 99),
      )
      .map((category) => ({
        category,
        rooms: [...portalRooms]
          .filter((r) => r.categoryId === category.id)
          .filter((room) =>
            matchesSearch(search, room.number, category.name, getCategoryName(room.categoryId)),
          )
          .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })),
      }))
      .filter((g) => g.rooms.length > 0);
  }, [categories, portalRooms, search, getCategoryName]);

  const columnRooms = useMemo(() => groups.flatMap((g) => g.rooms), [groups]);

  const legend = useMemo(() => {
    let green = 0;
    let yellow = 0;
    for (const ymd of days) {
      for (const room of columnRooms) {
        const s = getDayCellStatus(room, ymd, bookings);
        if (s === "confirmed") green++;
        else if (s === "provisional" || s === "complementary") yellow++;
      }
    }
    return { green, yellow };
  }, [days, columnRooms, bookings]);

  if (!ready) {
    return <p className="text-sm text-slate-500">Loading grid…</p>;
  }

  if (days.length === 0) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Choose a valid date range above to load the sheet.
      </p>
    );
  }

  const compact = days.length > 21;

  return (
    <div className="space-y-3">
      <div className="flex flex-nowrap items-center gap-3 overflow-x-auto rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 shadow-sm sm:flex-wrap sm:gap-4 sm:px-4 dark:border-slate-800 dark:bg-slate-900">
        <LegendSwatch className="bg-emerald-500" label="Confirmed" count={legend.green} />
        <LegendSwatch className="bg-yellow-200" label="Hold" count={legend.yellow} />
        <span className="hidden text-slate-400 sm:inline">Empty = vacant · Guest names hidden</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="max-h-[min(70vh,calc(100dvh-13rem))] overflow-auto sm:max-h-[calc(100vh-15rem)]">
          <table className="min-w-full border-collapse text-left text-[11px]">
            <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800">
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-30 min-w-[4.75rem] border-r border-slate-200 bg-slate-100 px-2 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  Date
                </th>
                {groups.map(({ category, rooms: groupRooms }) => (
                  <th
                    key={category.id}
                    colSpan={groupRooms.length}
                    className="border-l border-slate-200 px-1 py-1.5 text-center text-[10px] font-bold uppercase text-indigo-700 dark:border-slate-700 dark:text-indigo-300"
                  >
                    {category.name}
                  </th>
                ))}
                <th
                  rowSpan={2}
                  className="min-w-[2.5rem] border-l border-slate-200 px-1 py-1 text-center text-[9px] font-bold uppercase dark:border-slate-700"
                >
                  C
                </th>
                <th
                  rowSpan={2}
                  className="min-w-[2.5rem] border-l border-slate-200 px-1 py-1 text-center text-[9px] font-bold uppercase dark:border-slate-700"
                >
                  P
                </th>
              </tr>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                {columnRooms.map((room) => (
                  <th
                    key={room.id}
                    className="min-w-[4.25rem] max-w-[5.5rem] border-l border-slate-200 px-0.5 py-1 text-center font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    title={getCategoryName(room.categoryId)}
                  >
                    {room.number}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {days.map((ymd) => {
                const d = parseYmd(ymd);
                let confirmed = 0;
                let provisional = 0;
                return (
                  <tr key={ymd} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="sticky left-0 z-10 whitespace-nowrap border-r border-slate-200 bg-slate-50 px-2 py-1 font-medium tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      <span className="block">{formatDayHeader(d).label}</span>
                      {!compact ? (
                        <span className="text-[9px] font-normal text-slate-400">
                          {formatDayHeader(d).weekday}
                        </span>
                      ) : null}
                    </td>
                    {columnRooms.map((room) => {
                      const status = getDayCellStatus(room, ymd, bookings);
                      if (status === "confirmed") confirmed++;
                      if (status === "provisional" || status === "complementary") provisional++;
                      return (
                        <td
                          key={room.id + ymd}
                          className={`max-w-[5.5rem] border-l border-slate-100 px-0.5 py-0.5 align-top dark:border-slate-800 ${cellFill[status]} ${compact ? "h-6" : "h-8"}`}
                          title={cellStatusLabel(status)}
                          aria-label={cellStatusLabel(status)}
                        />
                      );
                    })}
                    <td className="border-l border-slate-100 px-1 py-0.5 text-center font-semibold tabular-nums dark:border-slate-800">
                      {confirmed}
                    </td>
                    <td className="border-l border-slate-100 px-1 py-0.5 text-center font-semibold tabular-nums dark:border-slate-800">
                      {provisional}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function LegendSwatch({
  className,
  label,
  count,
}: {
  className: string;
  label: string;
  count: number;
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <span className={`h-3 w-5 rounded-sm ring-1 ring-slate-200/80 ${className}`} />
      {label}
      <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">{count}</span>
    </span>
  );
}