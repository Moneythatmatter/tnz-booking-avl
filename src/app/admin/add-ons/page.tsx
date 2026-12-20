"use client";

import { Package, Plus, Sparkles, Tag } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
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
import type { AddOn, AddOnChargeType } from "@/lib/types";

const CHARGE_LABELS: Record<AddOnChargeType, string> = {
  per_stay: "Per stay",
  per_night: "Per night",
  per_person: "Per person",
};

type AddOnModal = "add" | "edit" | null;

export default function AddOnsPage() {
  const { addOns, addAddOn, updateAddOn, deleteAddOn } = useDemoStore();

  const [addOnModal, setAddOnModal] = useState<AddOnModal>(null);
  const [editing, setEditing] = useState<AddOn | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("500");
  const [chargeType, setChargeType] = useState<AddOnChargeType>("per_person");
  const [active, setActive] = useState(true);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [chargeFilter, setChargeFilter] = useState<AddOnChargeType | "all">("all");
  const [draftActiveFilter, setDraftActiveFilter] = useState(activeFilter);
  const [draftChargeFilter, setDraftChargeFilter] = useState(chargeFilter);

  const activeFilterCount = countTruthyFilters([
    { value: activeFilter, defaultValue: "all" },
    { value: chargeFilter, defaultValue: "all" },
  ]);

  const filteredAddOns = useMemo(() => {
    return addOns.filter((item) => {
      if (
        !matchesSearch(
          search,
          item.name,
          item.description,
          item.price,
          CHARGE_LABELS[item.chargeType],
        )
      ) {
        return false;
      }
      if (activeFilter === "active" && !item.active) return false;
      if (activeFilter === "inactive" && item.active) return false;
      if (chargeFilter !== "all" && item.chargeType !== chargeFilter) return false;
      return true;
    });
  }, [addOns, search, activeFilter, chargeFilter]);

  const activeAddOns = useMemo(() => addOns.filter((a) => a.active), [addOns]);
  const inactiveCount = addOns.length - activeAddOns.length;
  const avgActivePrice = useMemo(() => {
    if (activeAddOns.length === 0) return 0;
    return Math.round(
      activeAddOns.reduce((sum, a) => sum + a.price, 0) / activeAddOns.length,
    );
  }, [activeAddOns]);

  function openAddAddOn() {
    setEditing(null);
    setName("");
    setDescription("");
    setPrice("500");
    setChargeType("per_person");
    setActive(true);
    setError(null);
    setAddOnModal("add");
  }

  function openEditAddOn(item: AddOn) {
    setEditing(item);
    setName(item.name);
    setDescription(item.description);
    setPrice(String(item.price));
    setChargeType(item.chargeType);
    setActive(item.active);
    setError(null);
    setAddOnModal("edit");
  }

  function closeAddOnModal() {
    setAddOnModal(null);
    setEditing(null);
    setError(null);
  }

  useEffect(() => {
    if (!addOnModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeAddOnModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addOnModal]);

  async function handleAddOnSubmit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(price);
    if (addOnModal === "add") {
      const result = await addAddOn(name, description, amount, chargeType, active);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeAddOnModal();
      return;
    }
    if (addOnModal === "edit" && editing) {
      const result = await updateAddOn(editing.id, {
        name,
        description,
        price: amount,
        chargeType,
        active,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeAddOnModal();
    }
  }

  return (
    <>
      <PageHeader
        title="Add-ons"
        description="Define extra services guests can purchase with room reservations."
        hideDescriptionOnMobile
        action={
          <button type="button" onClick={openAddAddOn} className="btn-primary btn-header">
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New add-on</span>
          </button>
        }
      />

      <main className="admin-main space-y-8">
        <div className="admin-stat-grid sm:grid-cols-2 lg:grid-cols-4">
          <StatCard compact label="Catalog items" value={addOns.length} icon={Package} tone="indigo" />
          <StatCard compact label="Active" value={activeAddOns.length} icon={Sparkles} tone="emerald" />
          <StatCard compact label="Inactive" value={inactiveCount} icon={Tag} tone="slate" />
          <StatCard
            compact
            label="Avg. active price"
            value={activeAddOns.length === 0 ? "—" : formatCurrency(avgActivePrice)}
            icon={Package}
            tone="cyan"
          />
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Add-on catalog</h2>
          <AdminListFiltersModal
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onClear={() => {
              setActiveFilter("all");
              setChargeFilter("all");
              setDraftActiveFilter("all");
              setDraftChargeFilter("all");
            }}
            onApply={() => {
              setActiveFilter(draftActiveFilter);
              setChargeFilter(draftChargeFilter);
            }}
          >
            <AdminFilterField label="Status">
              <AdminFilterSelect
                value={draftActiveFilter}
                onChange={(e) =>
                  setDraftActiveFilter(e.target.value as "all" | "active" | "inactive")
                }
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </AdminFilterSelect>
            </AdminFilterField>
            <AdminFilterField label="Charge type">
              <AdminFilterSelect
                value={draftChargeFilter}
                onChange={(e) =>
                  setDraftChargeFilter(e.target.value as AddOnChargeType | "all")
                }
              >
                <option value="all">All</option>
                <option value="per_stay">Per stay</option>
                <option value="per_night">Per night</option>
                <option value="per_person">Per person</option>
              </AdminFilterSelect>
            </AdminFilterField>
          </AdminListFiltersModal>
          <AdminDataTable
            toolbar={
              <AdminListToolbar
                search={search}
                onSearchChange={setSearch}
                placeholder="Search add-on name, description…"
                onOpenFilters={() => {
                  setDraftActiveFilter(activeFilter);
                  setDraftChargeFilter(chargeFilter);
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
                  <th className="px-6 py-3.5 font-medium">Name</th>
                  <th className="px-6 py-3.5 font-medium">Price</th>
                  <th className="px-6 py-3.5 font-medium">Charge</th>
                  <th className="px-6 py-3.5 font-medium">Status</th>
                  <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className={tableBodyDivideClass}>
                {addOns.length === 0 ? (
                  <AdminTableEmpty
                    colSpan={6}
                    message="No add-ons yet — create your first service."
                  />
                ) : filteredAddOns.length === 0 ? (
                  <AdminTableEmpty colSpan={6} message="No add-ons match your search or filters." />
                ) : (
                  filteredAddOns.map((item, index) => (
                    <tr key={item.id} className={tableRowHoverClass}>
                      <td className={serialCellClass}>{index + 1}</td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{item.name}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.description}</p>
                      </td>
                      <td className="px-6 py-4 font-semibold text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                        {CHARGE_LABELS[item.chargeType]}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            item.active
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {item.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <RowActions
                          onEdit={() => openEditAddOn(item)}
                          onDelete={() => {
                            if (!window.confirm(`Delete "${item.name}"?`)) return;
                            void deleteAddOn(item.id).then((result) => {
                              if (!result.ok) window.alert(result.error);
                            });
                          }}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </AdminDataTable>
        </section>
      </main>

      <FloatingModal
        open={addOnModal !== null}
        onClose={closeAddOnModal}
        title={addOnModal === "edit" ? "Edit add-on" : "New add-on"}
        description="Extras sold on top of room nights."
        footer={
          <>
            <button type="button" onClick={closeAddOnModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button type="submit" form="addon-catalog-form" className="btn-primary h-10">
              Save
            </button>
          </>
        }
      >
        <form id="addon-catalog-form" onSubmit={handleAddOnSubmit} className="space-y-3">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </p>
          ) : null}
          <ModalField label="Name" required>
            <input
              required
              className={modalInputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </ModalField>
          <ModalField label="Description">
            <textarea
              rows={2}
              className={`${modalInputClass} resize-y py-2.5`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </ModalField>
          <div className="grid gap-3 sm:grid-cols-2">
            <ModalField label="Price (INR)" required>
              <input
                required
                type="number"
                min={0}
                className={modalInputClass}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </ModalField>
            <ModalField label="Charge type" required>
              <select
                className={modalInputClass}
                value={chargeType}
                onChange={(e) => setChargeType(e.target.value as AddOnChargeType)}
              >
                {(Object.keys(CHARGE_LABELS) as AddOnChargeType[]).map((key) => (
                  <option key={key} value={key}>
                    {CHARGE_LABELS[key]}
                  </option>
                ))}
              </select>
            </ModalField>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Available for new bookings
          </label>
        </form>
      </FloatingModal>
    </>
  );
}