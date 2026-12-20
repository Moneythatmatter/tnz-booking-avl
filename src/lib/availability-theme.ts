/** PMS reference palette (screenshot-aligned). */
export const PMS = {
  /** Blocked row + footer summary (Bookings / Occupancy / Available) */
  summaryBar: "#0f4c5c",
  summaryBarBorder: "#0d3d4a",
  todayGreen: "#00695c",
  toggleActive: "#3949ab",
  cellAvailable: "#f1f5f9",
  cellAvailableBorder: "#e2e8f0",
  cellHover: "#e2e8f0",
  cellHoverBorder: "#94a3b8",
  cellInHouse: "#00a878",
  cellReserved: "#42a5f5",
  /** Complimentary / complementary stays on the availability grid */
  cellComplementary: "#fef08a",
  cellComplementaryBorder: "#ca8a04",
  /** Maintenance / out-of-order cells */
  cellMaintenance: "#fca5a5",
  cellMaintenanceBorder: "#ef4444",
  maintenanceFill: "#fca5a5",
  categoryStandard: "#ffffff",
  categoryDeluxe: "#ffffff",
  categorySuite: "#ffffff",
  categoryHeader: "#f8fafc",
  dateHeaderBg: "#ffffff",
  rowBg: "#ffffff",
  todayHighlight: "#ecfdf5",
  todayDateColumn: "#d1fae5",
  todayCellVacant: "#dcfce7",
  todayCellVacantBorder: "#4ade80",
  legendInHouse: "#00897b",
  legendReserved: "#1e88e5",
  legendGroup: "#7e57c2",
  legendBlocked: "#cfd8dc",
  legendMaintenance: "#ffb74d",
  legendDirty: "#ffcdd2",
  footerAvailBadge: "#00a878",
  textMuted: "#4a5568",
} as const;

export const CATEGORY_DISPLAY_ORDER = ["cat-standard", "cat-deluxe", "cat-suite"] as const;

export function roomBedLabel(room: { capacity: number; number: string }): string {
  if (room.capacity >= 4) return "King";
  if (room.capacity === 3) return "King";
  const n = room.number.slice(-1);
  if (n === "3" || n === "4") return "Twin";
  return "Queen";
}