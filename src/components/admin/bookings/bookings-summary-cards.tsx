"use client";

import { BedDouble, CalendarDays, UserPlus, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";

export function BookingsSummaryCards({
  total,
  arrivingToday,
  inHouse,
  outstanding,
}: {
  total: number;
  arrivingToday: number;
  inHouse: number;
  outstanding: number;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        compact
        label="Total"
        value={total}
        icon={CalendarDays}
        tone="emerald"
      />
      <StatCard
        compact
        label="Arriving today"
        value={arrivingToday}
        icon={UserPlus}
        tone="cyan"
      />
      <StatCard compact label="In-house" value={inHouse} icon={BedDouble} tone="violet" />
      <StatCard
        compact
        label="Outstanding"
        value={outstanding}
        icon={Wallet}
        tone="amber"
      />
    </div>
  );
}