import type { RateSeason } from "@/lib/types";

export const RATE_SEASONS: { value: RateSeason; label: string; hint: string }[] = [
  { value: "high", label: "High season", hint: "Peak demand / holidays" },
  { value: "mid", label: "Mid season", hint: "Shoulder periods" },
  { value: "low", label: "Low season", hint: "Soft demand windows" },
];

export function seasonBadgeClass(season: RateSeason): string {
  switch (season) {
    case "high":
      return "bg-rose-50 text-rose-800 ring-rose-500/25 dark:bg-rose-950/40 dark:text-rose-200";
    case "mid":
      return "bg-amber-50 text-amber-900 ring-amber-500/25 dark:bg-amber-950/40 dark:text-amber-200";
    case "low":
      return "bg-emerald-50 text-emerald-800 ring-emerald-500/25 dark:bg-emerald-950/40 dark:text-emerald-200";
  }
}

export function seasonLabel(season: RateSeason): string {
  return RATE_SEASONS.find((s) => s.value === season)?.label ?? season;
}