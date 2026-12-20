"use client";

import type { ReactNode } from "react";
import { DemoStoreProvider } from "@/components/providers/demo-store";
import { AdminAccessGuard } from "@/components/admin/admin-access-guard";
import { AdminDataGate } from "@/components/admin/admin-data-gate";
import { AdminMobileHeader } from "@/components/admin/admin-mobile-header";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminSidebarBackdrop } from "@/components/admin/sidebar-backdrop";
import { AdminProvisionalAlertsBanner } from "@/components/admin/provisional-hold-alerts";
import { SidebarProvider } from "@/components/admin/sidebar-context";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DemoStoreProvider dataScope="admin">
      <SidebarProvider>
        <div className="mesh-admin-bg min-h-screen">
          <AdminSidebarBackdrop />
          <AdminSidebar />
          <div className="flex min-h-screen flex-col pl-0 transition-[padding] duration-200 md:pl-[4.75rem]">
            <AdminMobileHeader />
            <AdminAccessGuard>
              <AdminDataGate>
                <AdminProvisionalAlertsBanner />
                {children}
              </AdminDataGate>
            </AdminAccessGuard>
          </div>
        </div>
      </SidebarProvider>
    </DemoStoreProvider>
  );
}