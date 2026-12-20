"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { DemoStoreProvider } from "@/components/providers/demo-store";
import { TnxLogo } from "@/components/brand/tnx-logo";
import { clearSession, loadSession } from "@/lib/auth-session";

export function AgentShell({ children }: { children: ReactNode }) {
  return (
    <DemoStoreProvider dataScope="agent">
      <AgentChrome>{children}</AgentChrome>
    </DemoStoreProvider>
  );
}

function AgentChrome({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = typeof window !== "undefined" ? loadSession() : null;
  const title = session?.displayName ?? session?.email ?? "Travel agent";

  function signOut() {
    clearSession();
    router.push("/agent/login");
  }

  return (
    <div className="mesh-admin-bg min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <Link href="/agent/rooms" className="flex min-w-0 items-center gap-2">
            <TnxLogo size="sm" showWordmark={false} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                Agent portal
              </p>
              <p className="hidden text-[10px] text-slate-500 sm:block">
                Room availability · read only
              </p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden max-w-[8rem] truncate text-sm text-slate-600 md:inline dark:text-slate-400">
              {title}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="btn-secondary inline-flex h-9 items-center gap-1.5 px-2.5 text-sm sm:gap-2 sm:px-3"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}