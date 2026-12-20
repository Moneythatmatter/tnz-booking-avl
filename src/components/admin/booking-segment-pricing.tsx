"use client";

import { formatCurrency } from "@/lib/format";
import type { quoteSegmentStay } from "@/lib/segment-rate-quote";

type QuoteResult = ReturnType<typeof quoteSegmentStay> | null;

export function BookingSegmentPricing({
  agentSelected,
  segmentLabel,
  quote,
}: {
  agentSelected: boolean;
  segmentLabel?: string;
  quote: QuoteResult;
}) {
  if (!agentSelected) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200/80 bg-white/60 px-3 py-2.5 text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-950/40 dark:text-slate-400">
        Choose a travel agent above to load segment rates for this stay.
      </p>
    );
  }

  if (!quote) {
    return null;
  }

  if (!quote.ok) {
    if (quote.code === "dates") {
      return (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          {quote.message}
        </p>
      );
    }
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        <p className="font-medium">{quote.message}</p>
        {segmentLabel ? (
          <p className="mt-1 text-xs opacity-90">Segment: {segmentLabel}</p>
        ) : null}
        {quote.missingNights?.length ? (
          <p className="mt-2 text-xs">
            Missing rates for: {quote.missingNights.join(", ")}. Add periods under Segment
            pricing.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-cyan-50/50 px-5 py-4 dark:border-indigo-800/50 dark:from-indigo-950/30 dark:via-slate-950 dark:to-cyan-950/20">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Stay total</p>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
          {segmentLabel ? `${segmentLabel} · ` : ""}
          {quote.nightCount} night{quote.nightCount === 1 ? "" : "s"}
        </p>
      </div>
      <p className="text-3xl font-bold tabular-nums tracking-tight text-indigo-700 dark:text-indigo-300">
        {formatCurrency(quote.total)}
      </p>
    </div>
  );
}