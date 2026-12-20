"use client";

import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSidebar } from "@/components/admin/sidebar-context";

export function AdminMobileHeader() {
  const { setMobileOpen } = useSidebar();

  return (
    <header className="sticky top-0 z-40 relative flex h-14 items-center border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95">
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <Link
        href="/admin/dashboard"
        className="absolute left-1/2 flex max-w-[calc(100%-5rem)] -translate-x-1/2 items-center justify-center gap-2"
      >
        <Image src="/logo.svg" alt="" width={32} height={32} className="shrink-0 rounded-lg" />
        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
          TNX Admin
        </span>
      </Link>
    </header>
  );
}