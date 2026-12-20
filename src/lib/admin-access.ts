/** Permission keys for admin sidebar / routes */
export const ADMIN_PAGE_DEFINITIONS = [
  { id: "dashboard", href: "/admin/dashboard", label: "Dashboard" },
  { id: "room-categories", href: "/admin/room-categories", label: "Room categories" },
  { id: "rooms", href: "/admin/rooms", label: "Rooms" },
  { id: "availability", href: "/admin/availability", label: "Room availability" },
  { id: "bookings", href: "/admin/bookings", label: "All bookings" },
  { id: "add-ons", href: "/admin/add-ons", label: "Add-ons" },
  { id: "reports", href: "/admin/reports", label: "Reports" },
  { id: "market-segments", href: "/admin/market-segments", label: "Market segments" },
  { id: "prices", href: "/admin/prices", label: "Segment pricing" },
  { id: "travel-agents", href: "/admin/travel-agents", label: "Travel agents" },
  { id: "activity-log", href: "/admin/activity-log", label: "Activity log" },
  { id: "users", href: "/admin/users", label: "User management" },
] as const;

export type AdminPageId = (typeof ADMIN_PAGE_DEFINITIONS)[number]["id"];

export const ALL_ADMIN_PAGE_IDS: AdminPageId[] = ADMIN_PAGE_DEFINITIONS.map((p) => p.id);

export function pageIdForPath(pathname: string): AdminPageId | null {
  const match = ADMIN_PAGE_DEFINITIONS.find(
    (p) => pathname === p.href || pathname.startsWith(`${p.href}/`),
  );
  return match?.id ?? null;
}

export function canAccessPage(
  fullAccess: boolean | undefined,
  pageIds: string[] | undefined,
  pageId: AdminPageId,
): boolean {
  if (fullAccess) return true;
  return (pageIds ?? []).includes(pageId);
}

export function canAccessPath(
  fullAccess: boolean | undefined,
  pageIds: string[] | undefined,
  pathname: string,
): boolean {
  const pageId = pageIdForPath(pathname);
  if (!pageId) return true;
  return canAccessPage(fullAccess, pageIds, pageId);
}

export function firstAllowedHref(
  fullAccess: boolean | undefined,
  pageIds: string[] | undefined,
): string {
  if (fullAccess) return "/admin/dashboard";
  const ids = pageIds ?? [];
  const first = ADMIN_PAGE_DEFINITIONS.find((p) => ids.includes(p.id));
  return first?.href ?? "/login";
}