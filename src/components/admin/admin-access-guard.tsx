"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { canAccessPath, firstAllowedHref } from "@/lib/admin-access";
import { loadSession, type AuthSession } from "@/lib/auth-session";

export function AdminAccessGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setSession(loadSession());
    setChecked(true);
  }, []);

  useEffect(() => {
    if (!checked) return;
    const s = loadSession();
    if (!s || s.role !== "admin") {
      router.replace("/login");
      return;
    }
    if (!canAccessPath(s.fullAccess, s.pageIds, pathname)) {
      router.replace(firstAllowedHref(s.fullAccess, s.pageIds));
    }
  }, [checked, pathname, router]);

  if (!checked) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
        Loading…
      </div>
    );
  }

  if (!session || session.role !== "admin") return null;
  if (!canAccessPath(session.fullAccess, session.pageIds, pathname)) return null;

  return <>{children}</>;
}