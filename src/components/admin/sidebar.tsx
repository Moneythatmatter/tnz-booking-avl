"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  BedDouble,
  CalendarCheck,
  CalendarDays,
  IndianRupee,
  LayoutDashboard,
  Layers,
  LogOut,
  Package,
  PieChart,
  Plane,
  Shield,
  Users,
  UserCog,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SidebarBrand } from "@/components/admin/sidebar-brand";
import {
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_EXPANDED_WIDTH,
  useSidebar,
} from "@/components/admin/sidebar-context";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  ADMIN_PAGE_DEFINITIONS,
  canAccessPage,
  type AdminPageId,
} from "@/lib/admin-access";
import { clearSession } from "@/lib/auth-session";
import { useAdminSession } from "@/hooks/use-admin-session";

const NAV_ICONS: Record<AdminPageId, LucideIcon> = {
  dashboard: LayoutDashboard,
  "room-categories": Layers,
  rooms: BedDouble,
  availability: CalendarDays,
  bookings: CalendarCheck,
  "add-ons": Package,
  reports: BarChart3,
  "market-segments": PieChart,
  prices: IndianRupee,
  "travel-agents": Users,
  "activity-log": Activity,
  users: UserCog,
};

const portalLink = { href: "/agent/login", label: "Travel agent portal", icon: Plane };

export function AdminSidebar() {
  const pathname = usePathname();
  const { expanded, setExpanded, mobileOpen, setMobileOpen } = useSidebar();
  const collapsed = !expanded && !mobileOpen;
  const session = useAdminSession();

  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const navItems = ADMIN_PAGE_DEFINITIONS.filter((item) => {
    if (!session || session.role !== "admin") return true;
    return canAccessPage(session.fullAccess, session.pageIds, item.id);
  });

  return (
    <aside
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur-xl transition-[width,transform,box-shadow] duration-200 ease-out dark:border-slate-800 dark:bg-slate-950/95 max-md:w-[17.5rem] ${
        mobileOpen ? "max-md:translate-x-0 max-md:shadow-2xl" : "max-md:-translate-x-full"
      } ${
        expanded
          ? "md:shadow-2xl md:shadow-slate-300/40 dark:md:shadow-black/50"
          : "md:shadow-sm"
      }`}
      style={{
        width: isDesktop
          ? expanded
            ? SIDEBAR_EXPANDED_WIDTH
            : SIDEBAR_COLLAPSED_WIDTH
          : SIDEBAR_EXPANDED_WIDTH,
      }}
      aria-expanded={expanded || mobileOpen}
    >
      <SidebarBrand collapsed={collapsed} />

      <nav
        className={`relative flex-1 space-y-1 overflow-y-auto overflow-x-hidden ${
          collapsed ? "p-2 pt-3" : "px-3 py-4"
        }`}
      >
        {!collapsed ? (
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Menu
          </p>
        ) : null}
        {navItems.map(({ href, label, id }) => {
          const Icon = NAV_ICONS[id] ?? Shield;
          const active = pathname === href;
          return (
            <Link
              key={id}
              href={href}
              title={collapsed ? label : undefined}
              className={`flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
                collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"
              } ${
                active
                  ? "nav-active"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? "text-white" : ""}`}
                strokeWidth={active ? 2.25 : 2}
              />
              {!collapsed ? <span className="truncate">{label}</span> : null}
            </Link>
          );
        })}
        <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          {!collapsed ? (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Partner
            </p>
          ) : null}
          <Link
            href={portalLink.href}
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? portalLink.label : undefined}
            className={`flex items-center rounded-xl text-sm font-medium text-indigo-600 transition-all hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40 ${
              collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"
            }`}
          >
            <Plane className="h-4 w-4 shrink-0" />
            {!collapsed ? <span className="truncate">{portalLink.label}</span> : null}
          </Link>
        </div>
      </nav>

      <div
        className={`shrink-0 space-y-2 border-t border-slate-200/80 dark:border-slate-800 ${
          collapsed ? "p-2" : "p-4"
        }`}
      >
        <ThemeToggle
          className="w-full justify-center border-slate-200/80"
          showLabel={!collapsed}
        />
        <Link
          href="/login"
          onClick={() => clearSession()}
          title={collapsed ? "Sign out" : undefined}
          className={`flex items-center rounded-xl text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 ${
            collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed ? "Sign out" : null}
        </Link>
      </div>
    </aside>
  );
}