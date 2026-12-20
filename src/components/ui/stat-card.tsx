import type { LucideIcon } from "lucide-react";

type Tone = "indigo" | "emerald" | "amber" | "cyan" | "violet" | "slate";

const toneMap: Record<Tone, { gradient: string; value: string }> = {
  indigo: {
    gradient: "from-indigo-500 to-violet-600 shadow-indigo-500/25",
    value: "text-slate-900 dark:text-white",
  },
  emerald: {
    gradient: "from-emerald-500 to-teal-600 shadow-emerald-500/25",
    value: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    gradient: "from-amber-500 to-orange-600 shadow-amber-500/25",
    value: "text-amber-600 dark:text-amber-400",
  },
  cyan: {
    gradient: "from-cyan-500 to-blue-600 shadow-cyan-500/25",
    value: "text-cyan-600 dark:text-cyan-400",
  },
  violet: {
    gradient: "from-violet-500 to-purple-600 shadow-violet-500/25",
    value: "text-violet-600 dark:text-violet-400",
  },
  slate: {
    gradient: "from-slate-500 to-slate-600 shadow-slate-500/25",
    value: "text-slate-700 dark:text-slate-300",
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "indigo",
  compact = false,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: Tone;
  /** Shorter card — used on bookings summary row */
  compact?: boolean;
}) {
  const styles = toneMap[tone];
  return (
    <div
      className={`flex h-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 ${
        compact
          ? "relative min-h-[4.25rem] gap-2 px-3 py-2.5 pr-11 sm:min-h-[4.5rem] sm:gap-3 sm:px-4 sm:py-3 sm:pr-12"
          : "min-h-[5.5rem] gap-3 px-4 py-3 sm:min-h-[6.25rem] sm:gap-4 sm:px-5 sm:py-4"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p
          className={`line-clamp-2 font-medium uppercase tracking-wide text-slate-400 ${
            compact ? "text-[9px] leading-tight sm:text-[10px]" : "text-[10px] sm:text-xs"
          }`}
        >
          {label}
        </p>
        <p
          className={`truncate font-semibold ${styles.value} ${
            compact ? "mt-1 text-xl" : "mt-2 text-2xl"
          }`}
        >
          {value}
        </p>
      </div>
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${styles.gradient} ${
          compact
            ? "absolute right-2.5 top-1/2 h-8 w-8 -translate-y-1/2 shadow-md sm:right-3 sm:h-9 sm:w-9"
            : "h-10 w-10 sm:h-12 sm:w-12"
        }`}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} strokeWidth={2} />
      </div>
    </div>
  );
}