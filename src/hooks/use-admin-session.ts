"use client";

import { useEffect, useState } from "react";
import { loadSession, type AuthSession } from "@/lib/auth-session";

export function useAdminSession(): AuthSession | null {
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    setSession(loadSession());
    function onStorage(e: StorageEvent) {
      if (e.key === "tnx-session") setSession(loadSession());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return session;
}