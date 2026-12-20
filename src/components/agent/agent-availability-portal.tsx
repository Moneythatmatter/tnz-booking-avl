"use client";

import { LayoutGrid, Table2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { AgentCategoryView } from "@/components/agent/agent-category-view";
import { AgentDateRangeBar } from "@/components/agent/agent-date-range-bar";
import { AgentSpreadsheetGrid } from "@/components/agent/agent-spreadsheet-grid";
import { AgentTodaySummary } from "@/components/agent/agent-today-summary";
import { addDays, formatDayHeader, nightsInStay, toYmd } from "@/lib/availability-dates";

type ViewMode = "category" | "sheet";

function parseYmdLocal(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function AgentAvailabilityPortal() {
  const [view, setView] = useState<ViewMode>("sheet");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [roomSearch, setRoomSearch] = useState("");

  useEffect(() => {
    const start = new Date();
    setCheckIn(toYmd(start));
    setCheckOut(toYmd(addDays(start, 14)));
  }, []);

  const nights = useMemo(() => nightsInStay(checkIn, checkOut), [checkIn, checkOut]);

  const rangeLabel = useMemo(() => {
    if (!checkIn || !checkOut || nights.length === 0) return "Select a valid date range";
    const a = formatDayHeader(parseYmdLocal(checkIn)).label;
    const b = formatDayHeader(parseYmdLocal(checkOut)).label;
    const monthName = parseYmdLocal(checkIn).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
    const isFullMonth =
      checkIn.endsWith("-01") &&
      parseYmdLocal(checkOut).getDate() === 1 &&
      nights.length >= 28 &&
      nights.length <= 31;
    return isFullMonth
      ? `${monthName} · ${nights.length} days`
      : `${a} → ${b} · ${nights.length} day${nights.length === 1 ? "" : "s"}`;
  }, [checkIn, checkOut, nights.length]);

  function onDateChange(nextIn: string, nextOut: string) {
    if (nextOut <= nextIn) {
      setRangeError("End date must be after start date.");
    } else {
      setRangeError(null);
    }
  }

  return (
    <div className="portal-page">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-lg font-semibold text-slate-900 sm:text-xl dark:text-white">
          Room availability
        </h1>
        <div
          className="flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
          role="tablist"
          aria-label="View"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "sheet"}
            title="Day grid"
            onClick={() => setView("sheet")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition sm:px-2.5 sm:text-xs ${
              view === "sheet"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300"
            }`}
          >
            <Table2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "category"}
            title="Stay sheet"
            onClick={() => setView("category")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition sm:px-2.5 sm:text-xs ${
              view === "category"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300"
            }`}
          >
            <LayoutGrid className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Sheet</span>
          </button>
        </div>
      </div>

      <AgentDateRangeBar
        checkIn={checkIn}
        checkOut={checkOut}
        rangeLabel={rangeLabel}
        rangeError={rangeError}
        onCheckIn={(v) => {
          setCheckIn(v);
          onDateChange(v, checkOut);
        }}
        onCheckOut={(v) => {
          setCheckOut(v);
          onDateChange(checkIn, v);
        }}
      />

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <AdminListToolbar
          search={roomSearch}
          onSearchChange={setRoomSearch}
          placeholder="Search room or category…"
        />
      </section>

      {view === "category" ? (
        <AgentCategoryView
          checkIn={checkIn}
          checkOut={checkOut}
          nights={nights}
          search={roomSearch}
        />
      ) : (
        <AgentSpreadsheetGrid checkIn={checkIn} checkOut={checkOut} search={roomSearch} />
      )}

      <AgentTodaySummary />
    </div>
  );
}