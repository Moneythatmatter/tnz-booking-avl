"use client";

import { useSidebar } from "@/components/admin/sidebar-context";

export function AdminSidebarBackdrop() {
  const { mobileOpen, setMobileOpen } = useSidebar();

  if (!mobileOpen) return null;

  return (
    <button
      type="button"
      aria-label="Close menu"
      className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] md:hidden"
      onClick={() => setMobileOpen(false)}
    />
  );
}