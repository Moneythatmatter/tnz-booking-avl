"use client";

import { ExternalLink, KeyRound, Pencil, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { sanitizeUserFacingError } from "@/lib/client/user-facing-error";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import type { TravelAgentPublic } from "@/lib/travel-agents/types";
import { useDemoStore } from "@/components/providers/demo-store";
import {
  FloatingModal,
  ModalField,
  modalInputClass,
} from "@/components/ui/floating-modal";
import { StatCard } from "@/components/ui/stat-card";
import { serialCellClass, serialHeadClass } from "@/components/ui/table-serial";
import {
  tableBodyDivideClass,
  tableDivideClass,
  tableHeadClass,
  tableRowHoverClass,
} from "@/components/ui/table-shell";

type OperatorModal = "add" | "edit" | null;
type LoginModal = "create-login" | "edit-login" | null;

export default function TravelAgentsPage() {
  const { marketSegments, getMarketSegmentLabel, reloadAppState } = useDemoStore();

  const [agents, setAgents] = useState<TravelAgentPublic[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [operatorModal, setOperatorModal] = useState<OperatorModal>(null);
  const [loginModal, setLoginModal] = useState<LoginModal>(null);
  const [editing, setEditing] = useState<TravelAgentPublic | null>(null);

  const [companyCode, setCompanyCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [classification, setClassification] = useState("");
  const [address, setAddress] = useState("");
  const [addPortalLogin, setAddPortalLogin] = useState(false);

  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(true);
  const [operatorMarketSegmentId, setOperatorMarketSegmentId] = useState("");
  const [portalMarketSegmentId, setPortalMarketSegmentId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive" | "no-login">(
    "all",
  );
  const [segmentFilter, setSegmentFilter] = useState<string>("all");
  const [draftActiveFilter, setDraftActiveFilter] = useState(activeFilter);
  const [draftSegmentFilter, setDraftSegmentFilter] = useState(segmentFilter);

  const segmentChoices = useMemo(
    () => marketSegments.filter((s) => s.active),
    [marketSegments],
  );

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/travel-agents", { credentials: "include" });
      const data = (await res.json()) as { agents?: TravelAgentPublic[]; error?: string };
      if (!res.ok) {
        setLoadError(
          sanitizeUserFacingError(
            data.error ?? "Could not load travel agents. Check that you are signed in as admin.",
            "load",
          ),
        );
        setAgents([]);
        return;
      }
      setAgents(data.agents ?? []);
    } catch {
      setLoadError("Could not load travel agents. Check your connection and try again.");
      setAgents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const activeFilterCount = countTruthyFilters([
    { value: activeFilter, defaultValue: "all" },
    { value: segmentFilter, defaultValue: "all" },
  ]);

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const segmentLabel = agent.marketSegmentId
        ? getMarketSegmentLabel(agent.marketSegmentId)
        : "";
      if (
        !matchesSearch(
          search,
          agent.agencyName,
          agent.companyCode,
          agent.classification,
          agent.address,
          agent.loginId,
          segmentLabel,
        )
      ) {
        return false;
      }
      if (activeFilter === "no-login" && agent.hasCredentials) return false;
      if (activeFilter === "active" && (!agent.hasCredentials || !agent.active)) return false;
      if (activeFilter === "inactive" && (!agent.hasCredentials || agent.active)) return false;
      if (segmentFilter !== "all" && agent.marketSegmentId !== segmentFilter) return false;
      return true;
    });
  }, [agents, search, activeFilter, segmentFilter, getMarketSegmentLabel]);

  const portalActiveCount = agents.filter((a) => a.hasCredentials && a.active).length;

  function openAddOperator() {
    setEditing(null);
    setCompanyCode("");
    setCompanyName("");
    setClassification("");
    setAddress("");
    setAddPortalLogin(false);
    setLoginId("");
    setPassword("");
    setOperatorMarketSegmentId("");
    setPortalMarketSegmentId(segmentChoices[0]?.id ?? "");
    setError(null);
    setOperatorModal("add");
  }

  function openEditOperator(agent: TravelAgentPublic) {
    setEditing(agent);
    setCompanyCode(agent.companyCode);
    setCompanyName(agent.agencyName);
    setClassification(agent.classification);
    setAddress(agent.address ?? "");
    setOperatorMarketSegmentId(agent.operatorMarketSegmentId ?? "");
    setError(null);
    setOperatorModal("edit");
  }

  function openCreateLogin(agent: TravelAgentPublic) {
    setEditing(agent);
    setLoginId("");
    setPassword("");
    setActive(true);
    const preferred =
      agent.operatorMarketSegmentId ??
      agent.marketSegmentId ??
      segmentChoices[0]?.id ??
      "";
    const segmentId =
      preferred && segmentChoices.some((s) => s.id === preferred)
        ? preferred
        : (segmentChoices[0]?.id ?? "");
    setPortalMarketSegmentId(segmentId);
    setError(null);
    setLoginModal("create-login");
  }

  function openEditLogin(agent: TravelAgentPublic) {
    setEditing(agent);
    setLoginId(agent.loginId ?? "");
    setPassword("");
    setActive(agent.active);
    setPortalMarketSegmentId(agent.marketSegmentId ?? segmentChoices[0]?.id ?? "");
    setError(null);
    setLoginModal("edit-login");
  }

  function closeOperatorModal() {
    setOperatorModal(null);
    setEditing(null);
    setError(null);
  }

  function closeLoginModal() {
    setLoginModal(null);
    setEditing(null);
    setError(null);
  }

  async function afterAgentsChanged() {
    await reload();
    await reloadAppState();
  }

  async function handleOperatorSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (operatorModal === "add") {
        if (addPortalLogin && segmentChoices.length === 0) {
          setError(
            "Add at least one active market segment before creating a portal login.",
          );
          return;
        }
        const portalSegment = operatorMarketSegmentId.trim();
        if (addPortalLogin && !portalSegment) {
          setError("Choose a market segment above — required when adding a portal login.");
          return;
        }
        if (
          addPortalLogin &&
          portalSegment &&
          !segmentChoices.some((s) => s.id === portalSegment)
        ) {
          setError("Portal login requires an active market segment.");
          return;
        }
        if (addPortalLogin && (!loginId.trim() || !password)) {
          setError("Login ID and password are required for the portal login.");
          return;
        }
        const body: Record<string, unknown> = {
          companyCode,
          companyName,
          classification,
          address: address.trim() || null,
          marketSegmentId: operatorMarketSegmentId.trim() || null,
        };
        if (addPortalLogin) {
          body.loginId = loginId;
          body.password = password;
          body.portalMarketSegmentId = portalSegment;
        }
        const res = await fetch("/api/travel-agents", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Could not create tour operator.");
          return;
        }
      } else if (operatorModal === "edit" && editing) {
        const res = await fetch(`/api/travel-agents/${editing.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyCode,
            companyName,
            classification,
            address: address.trim() || null,
            marketSegmentId: operatorMarketSegmentId.trim() || null,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Could not update tour operator.");
          return;
        }
      }
      closeOperatorModal();
      await afterAgentsChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    try {
      if (loginModal === "create-login") {
        if (segmentChoices.length === 0) {
          setError("Add at least one active market segment before creating a portal login.");
          return;
        }
        if (!portalMarketSegmentId.trim()) {
          setError("Choose a market segment for portal pricing.");
          return;
        }
        const res = await fetch(`/api/travel-agents/${editing.id}/credentials`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loginId, password, marketSegmentId: portalMarketSegmentId }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Could not create login.");
          return;
        }
      } else if (loginModal === "edit-login") {
        const body: Record<string, unknown> = {
          active,
          marketSegmentId: portalMarketSegmentId,
        };
        if (loginId.trim()) body.loginId = loginId;
        if (password.trim()) body.password = password;

        const res = await fetch(`/api/travel-agents/${editing.id}/credentials`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Could not update login.");
          return;
        }
      }
      closeLoginModal();
      await afterAgentsChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(agent: TravelAgentPublic) {
    if (
      !window.confirm(
        `Remove portal login for ${agent.agencyName}? They will not be able to sign in until a new login is created.`,
      )
    ) {
      return;
    }
    const res = await fetch(`/api/travel-agents/${agent.id}/credentials`, {
      method: "DELETE",
      credentials: "include",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      window.alert(data.error ?? "Could not revoke login.");
      return;
    }
    await afterAgentsChanged();
  }

  return (
    <>
      <PageHeader
        title="Travel agents"
        description="Manage tour operators and optional agent portal logins."
        hideDescriptionOnMobile
        action={
          <>
            <Link
              href="/agent/login"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-header inline-flex items-center"
              aria-label="Open agent portal"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Portal</span>
            </Link>
            <button
              type="button"
              onClick={() => void reload()}
              className="btn-secondary btn-header"
              disabled={loading}
            >
              <span className="sm:hidden">Sync</span>
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={openAddOperator} className="btn-primary btn-header">
              <Plus className="h-4 w-4" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add operator</span>
            </button>
          </>
        }
      />

      <main className="admin-main">
        {loadError ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            {loadError}
          </p>
        ) : null}

        <div className="admin-stat-grid sm:grid-cols-2">
          <StatCard compact label="Tour operators" value={agents.length} icon={Users} tone="indigo" />
          <StatCard
            compact
            label="Active portal logins"
            value={portalActiveCount}
            icon={KeyRound}
            tone="emerald"
          />
        </div>

        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setActiveFilter("all");
            setSegmentFilter("all");
            setDraftActiveFilter("all");
            setDraftSegmentFilter("all");
          }}
          onApply={() => {
            setActiveFilter(draftActiveFilter);
            setSegmentFilter(draftSegmentFilter);
          }}
        >
          <AdminFilterField label="Portal status">
            <AdminFilterSelect
              value={draftActiveFilter}
              onChange={(e) =>
                setDraftActiveFilter(e.target.value as typeof activeFilter)
              }
            >
              <option value="all">All</option>
              <option value="no-login">No portal login yet</option>
              <option value="active">Login active</option>
              <option value="inactive">Login disabled</option>
            </AdminFilterSelect>
          </AdminFilterField>
          <AdminFilterField label="Market segment">
            <AdminFilterSelect
              value={draftSegmentFilter}
              onChange={(e) => setDraftSegmentFilter(e.target.value)}
            >
              <option value="all">All segments</option>
              {marketSegments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </AdminFilterSelect>
          </AdminFilterField>
        </AdminListFiltersModal>

        <AdminDataTable
          toolbar={
            <AdminListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search agency, code, classification…"
              onOpenFilters={() => {
                setDraftActiveFilter(activeFilter);
                setDraftSegmentFilter(segmentFilter);
                setFiltersOpen(true);
              }}
              activeFilterCount={activeFilterCount}
            />
          }
        >
          <table
            className={`w-full table-fixed text-left text-sm ${tableDivideClass}`}
          >
            <colgroup>
              <col className="w-11" />
              <col className="w-[28%]" />
              <col className="w-[10%]" />
              <col className="w-[11%]" />
              <col className="w-[13%]" />
              <col className="w-[14%]" />
              <col className="w-[11%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead className={tableHeadClass}>
              <tr>
                <th className={`${serialHeadClass} px-2`}>#</th>
                <th className="min-w-0 px-3 py-3.5 font-medium">Agency</th>
                <th className="px-3 py-3.5 font-medium">Code</th>
                <th className="px-3 py-3.5 font-medium">Class</th>
                <th className="min-w-0 px-3 py-3.5 font-medium">Segment</th>
                <th className="min-w-0 px-3 py-3.5 font-medium">Login ID</th>
                <th className="px-3 py-3.5 font-medium">Portal</th>
                <th className="px-3 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyDivideClass}>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Loading travel agents…
                  </td>
                </tr>
              ) : filteredAgents.length === 0 ? (
                <AdminTableEmpty
                  colSpan={8}
                  message={
                    agents.length === 0
                      ? "No tour operators yet. Use Add operator to create one."
                      : "No operators match your search or filters."
                  }
                />
              ) : null}
              {!loading
                ? filteredAgents.map((agent, index) => (
                    <tr key={agent.id} className={tableRowHoverClass}>
                      <td className={`${serialCellClass} px-2`}>{index + 1}</td>
                      <td className="min-w-0 px-3 py-3.5">
                        <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {agent.agencyName}
                        </p>
                        {agent.address ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                            {agent.address}
                          </p>
                        ) : null}
                      </td>
                      <td className="truncate px-3 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {agent.companyCode}
                      </td>
                      <td className="truncate px-3 py-3.5 text-slate-600 dark:text-slate-300">
                        {agent.classification}
                      </td>
                      <td className="min-w-0 truncate px-3 py-3.5 text-slate-600 dark:text-slate-300">
                        {agent.operatorMarketSegmentId
                          ? getMarketSegmentLabel(agent.operatorMarketSegmentId)
                          : agent.marketSegmentId
                            ? getMarketSegmentLabel(agent.marketSegmentId)
                            : "—"}
                      </td>
                      <td className="min-w-0 truncate px-3 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {agent.loginId ?? "—"}
                      </td>
                      <td className="px-3 py-3.5">
                        {!agent.hasCredentials ? (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-500/20">
                            No login
                          </span>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              agent.active
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                                : "bg-slate-100 text-slate-600 ring-1 ring-slate-500/20"
                            }`}
                          >
                            {agent.active ? "Active" : "Disabled"}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {agent.hasCredentials ? (
                            <button
                              type="button"
                              onClick={() => openEditLogin(agent)}
                              className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                            >
                              <KeyRound className="h-3.5 w-3.5" aria-hidden />
                              Edit login
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openCreateLogin(agent)}
                              className="mr-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                            >
                              Create login
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditOperator(agent)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-400"
                            aria-label="Edit tour operator"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </AdminDataTable>

        <p className="text-xs text-slate-500">
          Operator details are shared with your other property systems. Portal passwords are stored
          hashed and are never shown in the admin UI.
        </p>
      </main>

      <FloatingModal
        open={operatorModal !== null}
        onClose={closeOperatorModal}
        title={operatorModal === "edit" ? "Edit tour operator" : "Add tour operator"}
        description={
          operatorModal === "edit" && editing
            ? "Updates this tour operator."
            : "Creates a new tour operator."
        }
        footer={
          <>
            <button type="button" onClick={closeOperatorModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button
              type="submit"
              form="travel-operator-form"
              disabled={saving}
              className="btn-primary h-10 px-5 disabled:opacity-60"
            >
              {saving ? "Saving…" : operatorModal === "edit" ? "Save operator" : "Create operator"}
            </button>
          </>
        }
      >
        <form id="travel-operator-form" onSubmit={handleOperatorSubmit} className="space-y-4">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <ModalField label="Company code" hint="Unique short code (e.g. agency abbreviation).">
            <input
              required
              className={modalInputClass}
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
              autoComplete="off"
            />
          </ModalField>
          <ModalField label="Company name">
            <input
              required
              className={modalInputClass}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </ModalField>
          <ModalField label="Classification">
            <input
              required
              className={modalInputClass}
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              placeholder="e.g. Domestic, International"
            />
          </ModalField>
          <ModalField label="Address (optional)">
            <textarea
              className={`${modalInputClass} min-h-[72px] resize-y`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
            />
          </ModalField>
          <ModalField
            label={
              operatorModal === "add" && addPortalLogin
                ? "Market segment"
                : "Market segment (optional)"
            }
            hint={
              operatorModal === "add" && addPortalLogin
                ? "Used for this operator and for portal pricing when you add a login below."
                : "Used for reporting and defaults."
            }
            required={operatorModal === "add" && addPortalLogin}
          >
            <select
              className={modalInputClass}
              value={operatorMarketSegmentId}
              onChange={(e) => setOperatorMarketSegmentId(e.target.value)}
              required={operatorModal === "add" && addPortalLogin}
            >
              <option value="">
                {operatorModal === "add" && addPortalLogin ? "Select segment…" : "None"}
              </option>
              {(operatorModal === "add" && addPortalLogin ? segmentChoices : marketSegments).map(
                (seg) => (
                  <option key={seg.id} value={seg.id}>
                    {seg.code} — {seg.name}
                    {!seg.active ? " (inactive)" : ""}
                  </option>
                ),
              )}
            </select>
          </ModalField>
          {operatorModal === "add" ? (
            <>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={addPortalLogin}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setAddPortalLogin(next);
                    if (
                      next &&
                      segmentChoices.length > 0 &&
                      !operatorMarketSegmentId &&
                      segmentChoices[0]
                    ) {
                      setOperatorMarketSegmentId(segmentChoices[0].id);
                    }
                  }}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/30"
                />
                <span>
                  Also create TNX portal login
                  {segmentChoices.length === 0 ? (
                    <span className="mt-1 block text-xs font-normal text-amber-800 dark:text-amber-200">
                      You need an active{" "}
                      <Link href="/admin/market-segments" className="font-semibold underline">
                        market segment
                      </Link>{" "}
                      before you can save with a portal login.
                    </span>
                  ) : null}
                </span>
              </label>
              {addPortalLogin ? (
                <>
                  {segmentChoices.length === 0 ? (
                    <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      Create and activate a{" "}
                      <Link href="/admin/market-segments" className="font-semibold underline">
                        market segment
                      </Link>{" "}
                      to finish portal setup.
                    </p>
                  ) : null}
                  <ModalField label="Login ID">
                    <input
                      required
                      className={modalInputClass}
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      autoComplete="off"
                    />
                  </ModalField>
                  <ModalField label="Password" hint="Min 8 characters.">
                    <input
                      required
                      type="password"
                      className={modalInputClass}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </ModalField>
                </>
              ) : null}
            </>
          ) : null}
        </form>
      </FloatingModal>

      <FloatingModal
        open={loginModal !== null}
        onClose={closeLoginModal}
        title={loginModal === "edit-login" ? "Edit portal login" : "Create portal login"}
        description={
          editing
            ? `${editing.agencyName} · ${editing.companyCode}`
            : undefined
        }
        footer={
          <>
            {loginModal === "edit-login" && editing?.hasCredentials ? (
              <button
                type="button"
                onClick={() => void handleRevoke(editing)}
                className="mr-auto text-sm font-medium text-red-600 hover:text-red-500 dark:text-red-400"
              >
                Revoke login
              </button>
            ) : null}
            <button type="button" onClick={closeLoginModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button
              type="submit"
              form="travel-agent-auth-form"
              disabled={
                saving ||
                (loginModal === "create-login" && segmentChoices.length === 0)
              }
              className="btn-primary h-10 px-5 disabled:opacity-60"
            >
              {saving ? "Saving…" : loginModal === "edit-login" ? "Save" : "Create login"}
            </button>
          </>
        }
      >
        <form id="travel-agent-auth-form" onSubmit={handleLoginSubmit} className="space-y-4">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          {segmentChoices.length === 0 ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Add an active{" "}
              <Link href="/admin/market-segments" className="font-semibold underline">
                market segment
              </Link>{" "}
              first (used for agent pricing).
            </p>
          ) : null}
          <ModalField
            label="Market segment"
            hint="Used for agent pricing on the portal (can differ from the operator segment)."
          >
            <select
              required={segmentChoices.length > 0}
              disabled={segmentChoices.length === 0}
              className={modalInputClass}
              value={portalMarketSegmentId}
              onChange={(e) => setPortalMarketSegmentId(e.target.value)}
            >
              <option value="">
                {segmentChoices.length === 0 ? "No active segments" : "Select segment…"}
              </option>
              {segmentChoices.map((seg) => (
                <option key={seg.id} value={seg.id}>
                  {seg.code} — {seg.name}
                </option>
              ))}
            </select>
          </ModalField>
          <ModalField label="Login ID" hint="Used on the agent portal sign-in page.">
            <input
              required={loginModal === "create-login"}
              className={modalInputClass}
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="partner@agency.com"
              autoComplete="off"
            />
          </ModalField>
          <ModalField
            label={loginModal === "edit-login" ? "New password (optional)" : "Password"}
            hint="Min 8 characters. Stored hashed on the server."
          >
            <input
              required={loginModal === "create-login"}
              type="password"
              className={modalInputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </ModalField>
          {loginModal === "edit-login" ? (
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-slate-300"
              />
              Portal login active
            </label>
          ) : null}
        </form>
      </FloatingModal>
    </>
  );
}