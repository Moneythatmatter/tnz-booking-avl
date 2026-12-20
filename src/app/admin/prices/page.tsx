"use client";

import { CalendarRange, IndianRupee, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { SegmentPickerCards } from "@/components/admin/prices/segment-picker-cards";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
import type { RateSeason, SegmentRate } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { RATE_SEASONS, seasonBadgeClass, seasonLabel } from "@/lib/rate-season";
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

type DraftPeriod = {
  key: string;
  season: RateSeason;
  validFrom: string;
  validTo: string;
  amount: string;
};

function draftRow(key: string): DraftPeriod {
  return {
    key,
    season: "mid",
    validFrom: "",
    validTo: "",
    amount: "3500",
  };
}

const compactInput =
  "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100";

export default function SegmentPricesPage() {
  const {
    marketSegments,
    segmentRates,
    addSegmentRatesBatch,
    updateSegmentRate,
    deleteSegmentRate,
  } = useDemoStore();

  const activeSegments = marketSegments.filter((s) => s.active);

  const draftSeq = useRef(1);
  const [selectedSegmentId, setSelectedSegmentId] = useState("");
  const [draftRows, setDraftRows] = useState<DraftPeriod[]>([draftRow("draft-1")]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchSuccess, setBatchSuccess] = useState<string | null>(null);

  const [editRate, setEditRate] = useState<SegmentRate | null>(null);
  const [editSeason, setEditSeason] = useState<RateSeason>("mid");
  const [editFrom, setEditFrom] = useState("");
  const [editTo, setEditTo] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [rateSearch, setRateSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [seasonFilter, setSeasonFilter] = useState<RateSeason | "all">("all");
  const [draftSeasonFilter, setDraftSeasonFilter] = useState(seasonFilter);

  const activeFilterCount = countTruthyFilters([
    { value: seasonFilter, defaultValue: "all" },
  ]);

  useEffect(() => {
    if (!selectedSegmentId && activeSegments[0]) {
      setSelectedSegmentId(activeSegments[0].id);
    }
  }, [activeSegments, selectedSegmentId]);

  const selectedSegment = marketSegments.find((s) => s.id === selectedSegmentId);

  const segmentRatesList = useMemo(() => {
    if (!selectedSegmentId) return [];
    return segmentRates
      .filter((r) => r.marketSegmentId === selectedSegmentId)
      .sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  }, [segmentRates, selectedSegmentId]);

  const filteredRatesList = useMemo(() => {
    return segmentRatesList.filter((rate) => {
      if (
        !matchesSearch(
          rateSearch,
          rate.validFrom,
          rate.validTo,
          rate.amount,
          seasonLabel(rate.season),
        )
      ) {
        return false;
      }
      if (seasonFilter !== "all" && rate.season !== seasonFilter) return false;
      return true;
    });
  }, [segmentRatesList, rateSearch, seasonFilter]);

  const stats = useMemo(() => {
    const forSeg = segmentRates.filter((r) => r.marketSegmentId === selectedSegmentId);
    return {
      total: forSeg.length,
      high: forSeg.filter((r) => r.season === "high").length,
      mid: forSeg.filter((r) => r.season === "mid").length,
      low: forSeg.filter((r) => r.season === "low").length,
    };
  }, [segmentRates, selectedSegmentId]);

  function resetDrafts() {
    draftSeq.current = 1;
    setDraftRows([draftRow("draft-1")]);
  }

  function onSelectSegment(id: string) {
    setSelectedSegmentId(id);
    resetDrafts();
    setBatchError(null);
    setBatchSuccess(null);
    setAddModalOpen(false);
    setRateSearch("");
    setSeasonFilter("all");
    setDraftSeasonFilter("all");
  }

  function openAddModal() {
    resetDrafts();
    setBatchError(null);
    setAddModalOpen(true);
  }

  function closeAddModal() {
    setAddModalOpen(false);
    setBatchError(null);
  }

  function updateDraft(key: string, patch: Partial<DraftPeriod>) {
    setDraftRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addDraftRow() {
    draftSeq.current += 1;
    const key = `draft-${draftSeq.current}`;
    setDraftRows((rows) => [...rows, draftRow(key)]);
  }

  function removeDraftRow(key: string) {
    setDraftRows((rows) => (rows.length <= 1 ? rows : rows.filter((r) => r.key !== key)));
  }

  async function handleBatchSave(e: FormEvent) {
    e.preventDefault();
    setBatchError(null);
    setBatchSuccess(null);
    if (!selectedSegmentId) return;

    const result = await addSegmentRatesBatch(
      selectedSegmentId,
      draftRows.map((r) => ({
        season: r.season,
        validFrom: r.validFrom,
        validTo: r.validTo,
        amount: Number(r.amount),
      })),
    );

    if (!result.ok) {
      setBatchError(result.error);
      return;
    }

    setBatchSuccess(
      `Saved ${result.count} period${result.count === 1 ? "" : "s"} for ${selectedSegment?.code ?? "segment"}.`,
    );
    resetDrafts();
    setAddModalOpen(false);
  }

  function openEdit(rate: SegmentRate) {
    setEditRate(rate);
    setEditSeason(rate.season);
    setEditFrom(rate.validFrom);
    setEditTo(rate.validTo);
    setEditAmount(String(rate.amount));
    setEditError(null);
  }

  function closeEdit() {
    setEditRate(null);
    setEditError(null);
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editRate) return;
    const result = await updateSegmentRate(editRate.id, {
      marketSegmentId: editRate.marketSegmentId,
      season: editSeason,
      validFrom: editFrom,
      validTo: editTo,
      amount: Number(editAmount),
    });
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    closeEdit();
  }

  async function handleDelete(rate: SegmentRate) {
    if (!window.confirm(`Remove ${rate.validFrom} → ${rate.validTo}?`)) return;
    const result = await deleteSegmentRate(rate.id);
    if (!result.ok) window.alert(result.error);
  }

  useEffect(() => {
    if (!editRate && !addModalOpen) return;
    function onKey(ev: KeyboardEvent) {
      if (ev.key === "Escape") {
        if (addModalOpen) closeAddModal();
        if (editRate) closeEdit();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editRate, addModalOpen]);

  const canWork = activeSegments.length > 0;

  return (
    <>
      <PageHeader
        title="Segment pricing"
        description="Choose a market segment, then open the form to add one or many date periods and rates."
        hideDescriptionOnMobile
        action={
          selectedSegment && canWork ? (
            <button type="button" onClick={openAddModal} className="btn-primary btn-header">
              <Plus className="h-4 w-4" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add periods</span>
            </button>
          ) : undefined
        }
      />

      <main className="admin-main">
        {!canWork ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            Create an active{" "}
            <Link href="/admin/market-segments" className="font-semibold underline">
              market segment
            </Link>{" "}
            first.
          </p>
        ) : (
          <>
            {selectedSegment ? (
              <div className="admin-stat-grid sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  compact
                  label={`${selectedSegment.code} periods`}
                  value={stats.total}
                  icon={IndianRupee}
                  tone="indigo"
                />
                <StatCard compact label="High" value={stats.high} icon={CalendarRange} tone="violet" />
                <StatCard compact label="Mid" value={stats.mid} icon={CalendarRange} tone="amber" />
                <StatCard compact label="Low" value={stats.low} icon={CalendarRange} tone="emerald" />
              </div>
            ) : null}

            <SegmentPickerCards
              segments={activeSegments}
              selectedId={selectedSegmentId}
              onSelect={onSelectSegment}
            />

            {selectedSegment ? (
              <>
                {batchSuccess ? (
                  <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {batchSuccess}
                  </p>
                ) : null}

                <section className="space-y-3">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <SectionHeader
                      title="Saved periods"
                      subtitle={`Rates already defined for ${selectedSegment.code}.`}
                    />
                    <button type="button" onClick={openAddModal} className="btn-primary h-10 gap-2">
                      <Plus className="h-4 w-4" />
                      Add periods
                    </button>
                  </div>
                  <AdminListFiltersModal
                    open={filtersOpen}
                    onClose={() => setFiltersOpen(false)}
                    onClear={() => {
                      setSeasonFilter("all");
                      setDraftSeasonFilter("all");
                    }}
                    onApply={() => setSeasonFilter(draftSeasonFilter)}
                  >
                    <AdminFilterField label="Season band">
                      <AdminFilterSelect
                        value={draftSeasonFilter}
                        onChange={(e) =>
                          setDraftSeasonFilter(e.target.value as RateSeason | "all")
                        }
                      >
                        <option value="all">All seasons</option>
                        {RATE_SEASONS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </AdminFilterSelect>
                    </AdminFilterField>
                  </AdminListFiltersModal>
                  <AdminDataTable
                    toolbar={
                      <AdminListToolbar
                        search={rateSearch}
                        onSearchChange={setRateSearch}
                        placeholder="Search dates, rate, season…"
                        onOpenFilters={() => {
                          setDraftSeasonFilter(seasonFilter);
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
                          <th className="px-6 py-3.5 font-medium">Period band</th>
                          <th className="px-6 py-3.5 font-medium">Date range</th>
                          <th className="px-6 py-3.5 font-medium">Nightly rate</th>
                          <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className={tableBodyDivideClass}>
                        {segmentRatesList.length === 0 ? (
                          <AdminTableEmpty
                            colSpan={5}
                            message="No periods yet — click Add periods to define high / mid / low windows."
                          />
                        ) : filteredRatesList.length === 0 ? (
                          <AdminTableEmpty
                            colSpan={5}
                            message="No periods match your search or filters."
                          />
                        ) : (
                          filteredRatesList.map((rate, index) => (
                            <tr key={rate.id} className={tableRowHoverClass}>
                              <td className={serialCellClass}>{index + 1}</td>
                              <td className="px-6 py-4">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${seasonBadgeClass(rate.season)}`}
                                >
                                  {seasonLabel(rate.season)}
                                </span>
                              </td>
                              <td className="px-6 py-4 tabular-nums text-slate-600 dark:text-slate-300">
                                {rate.validFrom}{" "}
                                <span className="text-slate-400">→</span> {rate.validTo}
                              </td>
                              <td className="px-6 py-4 font-semibold text-indigo-600 dark:text-indigo-400">
                                {formatCurrency(rate.amount)}
                                <span className="ml-1 text-xs font-normal text-slate-500">
                                  / night
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <RowActions
                                  onEdit={() => openEdit(rate)}
                                  onDelete={() => handleDelete(rate)}
                                />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </AdminDataTable>
                </section>
              </>
            ) : null}
          </>
        )}
      </main>

      <FloatingModal
        open={addModalOpen && !!selectedSegment}
        onClose={closeAddModal}
        size="wide"
        title="Add date periods"
        description={
          selectedSegment
            ? `${selectedSegment.code} — ${selectedSegment.name}. Add multiple rows, then save once.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={addDraftRow}
              className="btn-secondary mr-auto h-10 gap-2"
            >
              <Plus className="h-4 w-4" />
              Add another period
            </button>
            <button type="button" onClick={closeAddModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button type="submit" form="add-periods-form" className="btn-primary h-10 px-6">
              Save periods
            </button>
          </>
        }
      >
        <form id="add-periods-form" onSubmit={handleBatchSave} className="space-y-3">
          {batchError ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {batchError}
            </p>
          ) : null}

          <div className="hidden gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid sm:grid-cols-[minmax(7rem,1fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_minmax(6rem,1fr)_2.5rem]">
            <span>Band</span>
            <span>From</span>
            <span>To</span>
            <span>Rate (₹)</span>
            <span />
          </div>

          {draftRows.map((row, index) => (
            <div
              key={row.key}
              className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50 sm:grid-cols-[minmax(7rem,1fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_minmax(6rem,1fr)_2.5rem] sm:items-center"
            >
              <div className="sm:contents">
                <label className="block text-xs font-medium text-slate-500 sm:hidden">
                  Period {index + 1} · band
                </label>
                <select
                  className={compactInput}
                  value={row.season}
                  onChange={(e) =>
                    updateDraft(row.key, { season: e.target.value as RateSeason })
                  }
                >
                  {RATE_SEASONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <PeriodField label={`Period ${index + 1} · from`} smOnly>
                <input
                  type="date"
                  required
                  className={compactInput}
                  value={row.validFrom}
                  onChange={(e) => updateDraft(row.key, { validFrom: e.target.value })}
                />
              </PeriodField>
              <PeriodField label="To" smOnly>
                <input
                  type="date"
                  required
                  className={compactInput}
                  value={row.validTo}
                  onChange={(e) => updateDraft(row.key, { validTo: e.target.value })}
                />
              </PeriodField>
              <PeriodField label="Nightly rate" smOnly>
                <input
                  type="number"
                  min={0}
                  step={100}
                  required
                  className={compactInput}
                  value={row.amount}
                  onChange={(e) => updateDraft(row.key, { amount: e.target.value })}
                />
              </PeriodField>
              <button
                type="button"
                onClick={() => removeDraftRow(row.key)}
                disabled={draftRows.length <= 1}
                className="flex h-10 w-10 items-center justify-center self-end rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 sm:self-center"
                aria-label="Remove period row"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </form>
      </FloatingModal>

      <FloatingModal
        open={!!editRate}
        onClose={closeEdit}
        title="Edit period"
        description={selectedSegment ? `${selectedSegment.code} — single period` : undefined}
        footer={
          <>
            <button type="button" onClick={closeEdit} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button type="submit" form="edit-rate-form" className="btn-primary h-10 px-5">
              Save changes
            </button>
          </>
        }
      >
        <form id="edit-rate-form" onSubmit={handleEditSubmit} className="space-y-4">
          {editError ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {editError}
            </p>
          ) : null}
          <ModalField label="Period band">
            <select
              className={modalInputClass}
              value={editSeason}
              onChange={(e) => setEditSeason(e.target.value as RateSeason)}
            >
              {RATE_SEASONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </ModalField>
          <div className="grid grid-cols-2 gap-3">
            <ModalField label="From">
              <input
                type="date"
                required
                className={modalInputClass}
                value={editFrom}
                onChange={(e) => setEditFrom(e.target.value)}
              />
            </ModalField>
            <ModalField label="To">
              <input
                type="date"
                required
                className={modalInputClass}
                value={editTo}
                onChange={(e) => setEditTo(e.target.value)}
              />
            </ModalField>
          </div>
          <ModalField label="Nightly rate (₹)">
            <input
              type="number"
              min={0}
              required
              className={modalInputClass}
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
            />
          </ModalField>
        </form>
      </FloatingModal>
    </>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  );
}

function PeriodField({
  label,
  smOnly,
  children,
}: {
  label: string;
  smOnly?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={smOnly ? "sm:contents" : undefined}>
      <label
        className={`mb-1 block text-xs font-medium text-slate-500 ${smOnly ? "sm:hidden" : ""}`}
      >
        {label}
      </label>
      {children}
    </div>
  );
}