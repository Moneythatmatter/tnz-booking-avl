import { nightsInStay, parseYmd } from "@/lib/availability-dates";
import type { SegmentRate } from "@/lib/types";

export type NightRateLine = {
  ymd: string;
  amount: number;
  season: SegmentRate["season"];
};

function pickRateForNight(rates: SegmentRate[], ymd: string): SegmentRate | undefined {
  const matches = rates.filter((r) => r.validFrom <= ymd && ymd <= r.validTo);
  if (matches.length === 0) return undefined;
  if (matches.length === 1) return matches[0];
  return [...matches].sort((a, b) => {
    const spanA = parseYmd(a.validTo).getTime() - parseYmd(a.validFrom).getTime();
    const spanB = parseYmd(b.validTo).getTime() - parseYmd(b.validFrom).getTime();
    return spanA - spanB;
  })[0];
}

export function quoteSegmentStay(
  segmentRates: SegmentRate[],
  segmentId: string,
  checkIn: string,
  checkOut: string,
):
  | { ok: true; lines: NightRateLine[]; total: number; nightCount: number }
  | { ok: false; code: "dates" | "missing_rates"; message: string; missingNights?: string[] } {
  const nights = nightsInStay(checkIn, checkOut);
  if (nights.length === 0) {
    return { ok: false, code: "dates", message: "Choose valid check-in and check-out dates." };
  }

  const rates = segmentRates.filter((r) => r.marketSegmentId === segmentId);
  const lines: NightRateLine[] = [];
  const missingNights: string[] = [];

  for (const ymd of nights) {
    const rate = pickRateForNight(rates, ymd);
    if (!rate) {
      missingNights.push(ymd);
      continue;
    }
    lines.push({ ymd, amount: rate.amount, season: rate.season });
  }

  if (missingNights.length > 0) {
    return {
      ok: false,
      code: "missing_rates",
      message: "No segment rate covers every night of this stay.",
      missingNights,
    };
  }

  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return { ok: true, lines, total, nightCount: lines.length };
}