"use client";

import { Crown, IndianRupee, Layers, Plus } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
import type { RoomCategory } from "@/lib/types";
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
import { formatCurrency } from "@/lib/format";

type ModalMode = "add" | "edit" | null;

export default function RoomCategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory } = useDemoStore();
  const [modal, setModal] = useState<ModalMode>(null);
  const [editing, setEditing] = useState<RoomCategory | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [baseRate, setBaseRate] = useState("3000");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minRate, setMinRate] = useState(0);
  const [draftMinRate, setDraftMinRate] = useState(0);

  const activeFilterCount = countTruthyFilters([
    { value: minRate, defaultValue: 0 },
  ]);

  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      if (!matchesSearch(search, cat.name, cat.description, cat.baseRate)) return false;
      if (minRate > 0 && cat.baseRate < minRate) return false;
      return true;
    });
  }, [categories, search, minRate]);

  function openAdd() {
    setEditing(null);
    setName("");
    setDescription("");
    setBaseRate("3000");
    setError(null);
    setModal("add");
  }

  function openEdit(cat: RoomCategory) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setBaseRate(String(cat.baseRate));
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
    const rate = Number(baseRate);
    if (!name.trim() || Number.isNaN(rate)) {
      setError("Please enter a name and valid base rate.");
      return;
    }
    if (modal === "add") {
      const result = await addCategory(name, description, rate);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
      return;
    }
    if (modal === "edit" && editing) {
      const result = await updateCategory(editing.id, name, description, rate);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
    }
  }

  async function handleDelete(cat: RoomCategory) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    const result = await deleteCategory(cat.id);
    if (!result.ok) window.alert(result.error);
  }

  return (
    <>
      <PageHeader
        title="Room categories"
        description="Define room types, descriptions, and nightly base rates."
        hideDescriptionOnMobile
        action={
          <button type="button" onClick={openAdd} className="btn-primary btn-header">
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add category</span>
          </button>
        }
      />

      <main className="admin-main">
        <div className="admin-stat-grid-3">
          <StatCard compact label="Total categories" value={categories.length} icon={Layers} tone="indigo" />
          <StatCard
            compact
            label="Avg. base rate"
            value={
              categories.length
                ? formatCurrency(
                    Math.round(
                      categories.reduce((s, c) => s + c.baseRate, 0) / categories.length,
                    ),
                  )
                : "—"
            }
            icon={IndianRupee}
            tone="cyan"
          />
          <div className="stat-only-sm">
            <StatCard
              compact
              label="Premium tier"
              value={
                categories.length
                  ? formatCurrency(Math.max(...categories.map((c) => c.baseRate)))
                  : "—"
              }
              icon={Crown}
              tone="violet"
            />
          </div>
        </div>

        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setDraftMinRate(0);
            setMinRate(0);
          }}
          onApply={() => setMinRate(draftMinRate)}
        >
          <AdminFilterField label="Minimum base rate (₹)">
            <input
              type="number"
              min={0}
              step={100}
              value={draftMinRate || ""}
              onChange={(e) => setDraftMinRate(Number(e.target.value) || 0)}
              className={`${modalInputClass} mt-1.5`}
              placeholder="0 = any"
            />
          </AdminFilterField>
        </AdminListFiltersModal>

        <AdminDataTable
          toolbar={
            <AdminListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search category, description…"
              onOpenFilters={() => {
                setDraftMinRate(minRate);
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
                <th className="px-6 py-3.5 font-medium">Category</th>
                <th className="px-6 py-3.5 font-medium">Description</th>
                <th className="px-6 py-3.5 font-medium">Base rate</th>
                <th className="px-6 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyDivideClass}>
              {filteredCategories.length === 0 ? (
                <AdminTableEmpty colSpan={5} message="No categories match your search or filters." />
              ) : null}
              {filteredCategories.map((cat, index) => (
                <tr key={cat.id} className={tableRowHoverClass}>
                  <td className={serialCellClass}>{index + 1}</td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{cat.name}</p>
                  </td>
                  <td className="max-w-md px-6 py-4 text-slate-600 dark:text-slate-300">
                    {cat.description}
                  </td>
                  <td className="px-6 py-4 font-medium text-indigo-600 dark:text-indigo-400">
                    {formatCurrency(cat.baseRate)}
                  </td>
                  <td className="px-6 py-4">
                    <RowActions
                      onEdit={() => openEdit(cat)}
                      onDelete={() => handleDelete(cat)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminDataTable>
      </main>

      <FloatingModal
        open={modal !== null}
        onClose={closeModal}
        title={modal === "edit" ? "Edit category" : "Add category"}
        description="Set the display name, description, and nightly rate for this room type."
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="btn-secondary h-10 px-4"
            >
              Cancel
            </button>
            <button type="submit" form="category-form" className="btn-primary h-10 px-5">
              {modal === "edit" ? "Save changes" : "Create category"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <ModalField label="Name">
            <input
              required
              className={modalInputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Premium"
            />
          </ModalField>
          <ModalField label="Description">
            <textarea
              className={modalInputClass}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What guests can expect..."
            />
          </ModalField>
          <ModalField label="Base rate (₹ / night)">
            <input
              required
              type="number"
              min={0}
              className={modalInputClass}
              value={baseRate}
              onChange={(e) => setBaseRate(e.target.value)}
            />
          </ModalField>
        </form>
      </FloatingModal>
    </>
  );
}
