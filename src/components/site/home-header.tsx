"use client";

import Link from "next/link";
import { TnxLogo } from "@/components/brand/tnx-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function HomeHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/70 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <TnxLogo href="/" size="sm" showWordmark />
        <div className="flex items-center gap-3">
          <ThemeToggle className="border-slate-200/80" />
          <Link href="/login" className="btn-primary h-10 px-4">
            Login
          </Link>
        </div>
      </div>
    </header>
  );
}