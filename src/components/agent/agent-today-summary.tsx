"use client";

import { useMemo } from "react";
import { CircleCheck, DoorOpen } from "lucide-react";
import { useDemoStore } from "@/components/providers/demo-store";
import { agentTodayInventory } from "@/lib/agent-portal-rooms";

export function AgentTodaySummary() {
  const { ready, rooms, bookings } = useDemoStore();

  const stats = useMemo(
    () => (ready ? agentTodayInventory(rooms, bookings) : null),
    [ready, rooms, bookings],
  );

  if (!stats) return null;

  return (
    <div className="mt-4 rounded-xl border border-slate-200/90 bg-white px-3 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-4">
      <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        Today
      </p>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-center sm:gap-8">
        <Stat
          icon={CircleCheck}
          label="Available today"
          value={stats.availableToday}
          tone="emerald"
        />
        <Stat icon={DoorOpen} label="Occupied today" value={stats.occupiedToday} tone="amber" />
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof CircleCheck;
  label: string;
  value: number;
  tone: "emerald" | "amber";
}) {
  const valueClass =
    tone === "emerald" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400";
  return (
    <div className="flex items-center justify-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
      <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      <div className="min-w-0 text-left">
        <p className="text-xs text-slate-600 dark:text-slate-400">{label}</p>
        <p className={`text-lg font-bold tabular-nums ${valueClass}`}>{value}</p>
      </div>
    </div>
  );
}