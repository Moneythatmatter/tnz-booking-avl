"use client";

import type { MarketSegment } from "@/lib/types";

const CODE_CHIP: Record<string, string> = {
  FIT: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  CORP: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  OTA: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
  GRP: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300",
};

function chipClass(code: string) {
  return CODE_CHIP[code.toUpperCase()] ?? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

type Props = {
  segments: MarketSegment[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export function SegmentPickerCards({ segments, selectedId, onSelect }: Props) {
  if (segments.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
        Market segment
      </h2>
      <div className="flex flex-wrap gap-2">
        {segments.map((seg) => {
          const selected = seg.id === selectedId;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => onSelect(seg.id)}
              className={`min-w-[7.5rem] rounded-lg border px-3 py-2 text-left transition ${
                selected
                  ? "border-indigo-500 bg-indigo-50 shadow-sm ring-1 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-950/40"
                  : "border-slate-200/90 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600"
              }`}
            >
              <span
                className={`inline-flex rounded px-1.5 py-px font-mono text-[10px] font-bold leading-none ${chipClass(seg.code)}`}
              >
                {seg.code}
              </span>
              <p className="mt-1 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {seg.name}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}