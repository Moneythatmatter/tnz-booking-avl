"use client";

import type { ReactNode } from "react";
import { useDemoStore } from "@/components/providers/demo-store";

export function AdminDataGate({ children }: { children: ReactNode }) {
  const { ready } = useDemoStore();

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500 dark:text-slate-400">
        Loading…
      </div>
    );
  }

  return <>{children}</>;
}