"use client";

import { useMemo, useState } from "react";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { useDemoStore } from "@/components/providers/demo-store";
import { formatDate } from "@/lib/format";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";

export default function ActivityLogPage() {
  const { activityLogs } = useDemoStore();

  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actorFilter, setActorFilter] = useState("all");
  const [draftActorFilter, setDraftActorFilter] = useState(actorFilter);

  const actors = useMemo(() => {
    const set = new Set(activityLogs.map((log) => log.actor));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [activityLogs]);

  const activeFilterCount = countTruthyFilters([
    { value: actorFilter, defaultValue: "all" },
  ]);

  const filteredLogs = useMemo(() => {
    return activityLogs.filter((log) => {
      if (!matchesSearch(search, log.action, log.detail, log.actor)) return false;
      if (actorFilter !== "all" && log.actor !== actorFilter) return false;
      return true;
    });
  }, [activityLogs, search, actorFilter]);

  return (
    <>
      <PageHeader
        title="Activity log"
        description="Audit trail of bookings, checkouts, and room updates."
        hideDescriptionOnMobile
      />

      <main className="admin-main">
        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setActorFilter("all");
            setDraftActorFilter("all");
          }}
          onApply={() => setActorFilter(draftActorFilter)}
        >
          <AdminFilterField label="Actor">
            <AdminFilterSelect
              value={draftActorFilter}
              onChange={(e) => setDraftActorFilter(e.target.value)}
            >
              <option value="all">All actors</option>
              {actors.map((actor) => (
                <option key={actor} value={actor}>
                  {actor}
                </option>
              ))}
            </AdminFilterSelect>
          </AdminFilterField>
        </AdminListFiltersModal>

        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <AdminListToolbar
            search={search}
            onSearchChange={setSearch}
            placeholder="Search action, detail, actor…"
            onOpenFilters={() => {
              setDraftActorFilter(actorFilter);
              setFiltersOpen(true);
            }}
            activeFilterCount={activeFilterCount}
          />
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredLogs.length === 0 ? (
              <li className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {activityLogs.length === 0
                  ? "No activity recorded yet."
                  : "No entries match your search or filters."}
              </li>
            ) : (
              filteredLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {log.action}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{log.detail}</p>
                  </div>
                  <div className="text-left text-xs text-slate-500 sm:text-right dark:text-slate-400">
                    <p>{log.actor}</p>
                    <p>{formatDate(log.createdAt)}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </main>
    </>
  );
}