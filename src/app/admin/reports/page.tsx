"use client";

import { PageHeader } from "@/components/admin/page-header";
import { AdminReportsPanel } from "@/components/admin/reports/admin-reports-panel";

export default function AdminReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports"
        description="Forecast occupancy, segment revenue, arrivals, and channel mix — all from your demo bookings and rates."
        hideDescriptionOnMobile
      />
      <main className="admin-main bg-slate-50/80 dark:bg-slate-950/40">
        <AdminReportsPanel />
      </main>
    </>
  );
}