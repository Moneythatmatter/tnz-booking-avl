import { addDays, parseYmd, toYmd } from "@/lib/availability-dates";
import type { Booking } from "@/lib/types";

/** Days a provisional reservation may block inventory before admin must act. */
export const PROVISIONAL_HOLD_DAYS = 14;

/** First calendar day the hold is considered overdue (inclusive). */
export function provisionalHoldDeadlineYmd(createdAtIso: string): string {
  const createdDay = toYmd(new Date(createdAtIso));
  return toYmd(addDays(parseYmd(createdDay), PROVISIONAL_HOLD_DAYS));
}

export function isProvisionalHoldOverdue(
  booking: Pick<Booking, "status" | "createdAt">,
  todayYmd: string,
): boolean {
  if (booking.status !== "provisional") return false;
  return todayYmd >= provisionalHoldDeadlineYmd(booking.createdAt);
}

export function provisionalHoldDaysOverdue(
  createdAtIso: string,
  todayYmd: string,
): number {
  const deadline = provisionalHoldDeadlineYmd(createdAtIso);
  if (todayYmd < deadline) return 0;
  return (
    Math.round((parseYmd(todayYmd).getTime() - parseYmd(deadline).getTime()) / 86_400_000) +
    1
  );
}

export function formatProvisionalHoldDeadline(createdAtIso: string): string {
  return parseYmd(provisionalHoldDeadlineYmd(createdAtIso)).toLocaleDateString("en-IN", {
    dateStyle: "medium",
  });
}

export function listProvisionalHoldOverdueBookings(
  bookings: Booking[],
  todayYmd: string,
): Booking[] {
  return bookings
    .filter((b) => isProvisionalHoldOverdue(b, todayYmd))
    .sort((a, b) => {
      const od =
        provisionalHoldDaysOverdue(b.createdAt, todayYmd) -
        provisionalHoldDaysOverdue(a.createdAt, todayYmd);
      if (od !== 0) return od;
      return a.checkIn.localeCompare(b.checkIn);
    });
}