import type { Booking, RoomStatus } from "@/lib/types";

const statusStyles: Record<RoomStatus, string> = {
  available:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-500/30",
  occupied:
    "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30",
  maintenance:
    "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30",
};

export function StatusBadge({ status }: { status: RoomStatus }) {
  const label =
    status === "available"
      ? "Available"
      : status === "occupied"
        ? "Occupied"
        : "Maintenance";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyles[status]}`}
    >
      {label}
    </span>
  );
}

const bookingStatusStyles: Record<Booking["status"], string> = {
  provisional:
    "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30",
  confirmed:
    "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-500/30",
  complementary:
    "bg-yellow-50 text-yellow-900 ring-yellow-600/25 dark:bg-yellow-950/50 dark:text-yellow-200 dark:ring-yellow-500/30",
  "checked-in":
    "bg-teal-50 text-teal-800 ring-teal-600/20 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-500/30",
  "checked-out":
    "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30",
  cancelled:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-500/30",
};

const bookingStatusLabels: Record<Booking["status"], string> = {
  provisional: "Provisional",
  confirmed: "Confirmed",
  complementary: "Complementary",
  "checked-in": "Checked in",
  "checked-out": "Checked out",
  cancelled: "Cancelled",
};

export function BookingStatusBadge({ status }: { status: Booking["status"] }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${bookingStatusStyles[status]}`}
    >
      {bookingStatusLabels[status]}
    </span>
  );
}