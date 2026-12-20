"use client";

import { PieChart, Plus, Tags } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
import type { MarketSegment } from "@/lib/types";
import {
  FloatingModal,
  ModalField,
  modalInputClass,
} from "@/components/ui/floating-modal";
import { RowActions } from "@/components/ui/row-actions";
import { StatCard } from "@/components/ui/stat-card";
import { serialCellClass, serialHeadClass } from "@/components/ui/table-serial";
import {
  tableBodyDivideClass,
  tableDivideClass,
  tableHeadClass,
  tableRowHoverClass,
} from "@/components/ui/table-shell";

type ModalMode = "add" | "edit" | null;

export default function MarketSegmentsPage() {
  const { marketSegments, addMarketSegment, updateMarketSegment, deleteMarketSegment } =
    useDemoStore();

  const [modal, setModal] = useState<ModalMode>(null);
  const [editing, setEditing] = useState<MarketSegment | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [draftActiveFilter, setDraftActiveFilter] = useState<"all" | "active" | "inactive">("all");

  const activeFilterCount = countTruthyFilters([
    { value: activeFilter, defaultValue: "all" },
  ]);

  const filteredSegments = useMemo(() => {
    return marketSegments.filter((segment) => {
      if (!matchesSearch(search, segment.code, segment.name, segment.description)) return false;
      if (activeFilter === "active" && !segment.active) return false;
      if (activeFilter === "inactive" && segment.active) return false;
      return true;
    });
  }, [marketSegments, search, activeFilter]);

  const activeCount = marketSegments.filter((s) => s.active).length;

  function openAdd() {
    setEditing(null);
    setCode("");
    setName("");
    setDescription("");
    setActive(true);
    setError(null);
    setModal("add");
  }

  function openEdit(segment: MarketSegment) {
    setEditing(segment);
    setCode(segment.code);
    setName(segment.name);
    setDescription(segment.description);
    setActive(segment.active);
    setError(null);
    setModal("edit");
  }

  function closeModal() {
    setModal(null);
    setEditing(null);
    setError(null);
  }

  useEffect(() => {
    if (!modal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (modal === "add") {
      const result = await addMarketSegment(code, name, description);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
      return;
    }
    if (modal === "edit" && editing) {
      const result = await updateMarketSegment(editing.id, {
        code,
        name,
        description,
        active,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
    }
  }

  async function handleDelete(segment: MarketSegment) {
    if (!window.confirm(`Delete market segment "${segment.name}" (${segment.code})?`)) return;
    const result = await deleteMarketSegment(segment.id);
    if (!result.ok) window.alert(result.error);
  }

  return (
    <>
      <PageHeader
        title="Market segments"
        description="Group demand sources for reporting, rate plans, and pickup analysis."
        hideDescriptionOnMobile
        action={
          <button type="button" onClick={openAdd} className="btn-primary btn-header">
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add segment</span>
          </button>
        }
      />

      <main className="admin-main">
        <div className="admin-stat-grid-3">
          <StatCard compact label="Total segments" value={marketSegments.length} icon={Tags} tone="indigo" />
          <StatCard compact label="Active" value={activeCount} icon={PieChart} tone="emerald" />
          <div className="stat-only-sm">
            <StatCard
              compact
              label="Inactive"
              value={marketSegments.length - activeCount}
              icon={Tags}
              tone="slate"
            />
          </div>
        </div>

        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setDraftActiveFilter("all");
            setActiveFilter("all");
          }}
          onApply={() => setActiveFilter(draftActiveFilter)}
        >
          <AdminFilterField label="Status">
            <AdminFilterSelect
              value={draftActiveFilter}
              onChange={(e) =>
                setDraftActiveFilter(e.target.value as "all" | "active" | "inactive")
              }
            >
              <option value="all">All</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </AdminFilterSelect>
          </AdminFilterField>
        </AdminListFiltersModal>

        <AdminDataTable
          toolbar={
            <AdminListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search code, name, description…"
              onOpenFilters={() => {
                setDraftActiveFilter(activeFilter);
                setFiltersOpen(true);
              }}
              activeFilterCount={activeFilterCount}
            />
          }
        >
          <table className={`min-w-full text-left text-sm ${tableDivideClass}`}>
            <thead className={tableHeadClass}>
              <tr>
                <th className={serialHeadClass}>#</th>
                <th className="px-6 py-3.5 font-medium">Code</th>
                <th className="px-6 py-3.5 font-medium">Name</th>
                <th className="px-6 py-3.5 font-medium">Description</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyDivideClass}>
              {marketSegments.length === 0 ? (
                <AdminTableEmpty
                  colSpan={6}
                  message="No market segments yet. Create your first segment to classify bookings."
                />
              ) : filteredSegments.length === 0 ? (
                <AdminTableEmpty colSpan={6} message="No segments match your search or filters." />
              ) : (
                filteredSegments.map((segment, index) => (
                  <tr key={segment.id} className={tableRowHoverClass}>
                    <td className={serialCellClass}>{index + 1}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                        {segment.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900 dark:text-slate-100">
                      {segment.name}
                    </td>
                    <td className="max-w-md px-6 py-4 text-slate-600 dark:text-slate-300">
                      {segment.description || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          segment.active
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {segment.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <RowActions
                        onEdit={() => openEdit(segment)}
                        onDelete={() => handleDelete(segment)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </AdminDataTable>
      </main>

      <FloatingModal
        open={modal !== null}
        onClose={closeModal}
        title={modal === "edit" ? "Edit market segment" : "Create market segment"}
        description="Use a short code for exports and a clear name for your team."
        footer={
          <>
            <button type="button" onClick={closeModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button type="submit" form="market-segment-form" className="btn-primary h-10 px-5">
              {modal === "edit" ? "Save changes" : "Create segment"}
            </button>
          </>
        }
      >
        <form id="market-segment-form" onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <ModalField label="Code">
            <input
              required
              className={`${modalInputClass} font-mono uppercase`}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. FIT"
              maxLength={12}
            />
          </ModalField>
          <ModalField label="Name">
            <input
              required
              className={modalInputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Corporate negotiated"
            />
          </ModalField>
          <ModalField label="Description">
            <textarea
              className={modalInputClass}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When to use this segment..."
            />
          </ModalField>
          {modal === "edit" ? (
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600"
              />
              Active (available for new bookings)
            </label>
          ) : null}
        </form>
      </FloatingModal>
    </>
  );
}