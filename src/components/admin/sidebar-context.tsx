"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type SidebarContextValue = {
  /** True while sidebar is hovered (flyout open). */
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  /** Phone drawer open (below `md`). */
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [expanded, setExpandedState] = useState(false);
  const [mobileOpen, setMobileOpenState] = useState(false);

  const setExpanded = useCallback((value: boolean) => {
    setExpandedState(value);
  }, []);

  const setMobileOpen = useCallback((value: boolean) => {
    setMobileOpenState(value);
  }, []);

  const value = useMemo(
    () => ({ expanded, setExpanded, mobileOpen, setMobileOpen }),
    [expanded, setExpanded, mobileOpen, setMobileOpen],
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within SidebarProvider");
  return ctx;
}

export const SIDEBAR_COLLAPSED_WIDTH = "4.75rem";
export const SIDEBAR_EXPANDED_WIDTH = "17.5rem";