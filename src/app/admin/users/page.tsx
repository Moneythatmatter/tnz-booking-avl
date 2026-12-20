"use client";

import { Plus, Shield, UserCog } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
import {
  ADMIN_PAGE_DEFINITIONS,
  type AdminPageId,
} from "@/lib/admin-access";
import type { AdminUser } from "@/lib/types";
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
import { useAdminSession } from "@/hooks/use-admin-session";

type ModalMode = "add" | "edit" | null;

function accessSummary(user: AdminUser): string {
  if (user.fullAccess) return "Full access";
  if (user.pageIds.length === 0) return "No pages";
  if (user.pageIds.length <= 3) {
    return user.pageIds
      .map((id) => ADMIN_PAGE_DEFINITIONS.find((p) => p.id === id)?.label ?? id)
      .join(", ");
  }
  return `${user.pageIds.length} pages`;
}

export default function UserManagementPage() {
  const { adminUsers, addAdminUser, updateAdminUser, deleteAdminUser } = useDemoStore();
  const session = useAdminSession();

  const [modal, setModal] = useState<ModalMode>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(true);
  const [fullAccess, setFullAccess] = useState(false);
  const [pageIds, setPageIds] = useState<AdminPageId[]>([]);
  const [error, setError] = useState<string | null>(null);

  const activeCount = adminUsers.filter((u) => u.active).length;
  const fullAccessCount = adminUsers.filter((u) => u.fullAccess).length;

  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [accessFilter, setAccessFilter] = useState<"all" | "full" | "limited">("all");
  const [draftActiveFilter, setDraftActiveFilter] = useState(activeFilter);
  const [draftAccessFilter, setDraftAccessFilter] = useState(accessFilter);

  const activeFilterCount = countTruthyFilters([
    { value: activeFilter, defaultValue: "all" },
    { value: accessFilter, defaultValue: "all" },
  ]);

  const filteredUsers = useMemo(() => {
    return [...adminUsers]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((user) => {
        if (!matchesSearch(search, user.name, user.email, accessSummary(user))) return false;
        if (activeFilter === "active" && !user.active) return false;
        if (activeFilter === "inactive" && user.active) return false;
        if (accessFilter === "full" && !user.fullAccess) return false;
        if (accessFilter === "limited" && user.fullAccess) return false;
        return true;
      });
  }, [adminUsers, search, activeFilter, accessFilter]);

  function openAdd() {
    setEditing(null);
    setName("");
    setEmail("");
    setPassword("");
    setActive(true);
    setFullAccess(false);
    setPageIds(["dashboard", "bookings"]);
    setError(null);
    setModal("add");
  }

  function openEdit(user: AdminUser) {
    setEditing(user);
    setName(user.name);
    setEmail(user.email);
    setPassword(user.password);
    setActive(user.active);
    setFullAccess(user.fullAccess);
    setPageIds(user.pageIds as AdminPageId[]);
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

  function togglePage(id: AdminPageId) {
    setPageIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  function selectAllPages() {
    setPageIds(ADMIN_PAGE_DEFINITIONS.map((p) => p.id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      name,
      email,
      password,
      active,
      fullAccess,
      pageIds: fullAccess ? [] : pageIds,
    };
    if (!fullAccess && pageIds.length === 0) {
      setError("Select at least one page, or enable full access.");
      return;
    }
    if (modal === "add") {
      const result = await addAdminUser(payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
      return;
    }
    if (modal === "edit" && editing) {
      const result = await updateAdminUser(editing.id, payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
    }
  }

  return (
    <>
      <PageHeader
        title="User management"
        description="Create staff accounts and control which admin pages each user can open."
        hideDescriptionOnMobile
        action={
          <button type="button" onClick={openAdd} className="btn-primary btn-header">
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New user</span>
          </button>
        }
      />

      <main className="admin-main space-y-8">
        <div className="admin-stat-grid-3">
          <StatCard compact label="Total users" value={adminUsers.length} icon={UserCog} tone="indigo" />
          <StatCard compact label="Active" value={activeCount} icon={Shield} tone="emerald" />
          <div className="stat-only-sm">
            <StatCard compact label="Full access" value={fullAccessCount} icon={Shield} tone="violet" />
          </div>
        </div>

        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setActiveFilter("all");
            setAccessFilter("all");
            setDraftActiveFilter("all");
            setDraftAccessFilter("all");
          }}
          onApply={() => {
            setActiveFilter(draftActiveFilter);
            setAccessFilter(draftAccessFilter);
          }}
        >
          <AdminFilterField label="Account status">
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
          <AdminFilterField label="Access">
            <AdminFilterSelect
              value={draftAccessFilter}
              onChange={(e) =>
                setDraftAccessFilter(e.target.value as "all" | "full" | "limited")
              }
            >
              <option value="all">All</option>
              <option value="full">Full access</option>
              <option value="limited">Page-limited</option>
            </AdminFilterSelect>
          </AdminFilterField>
        </AdminListFiltersModal>

        <AdminDataTable
          toolbar={
            <AdminListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search name, email, access…"
              onOpenFilters={() => {
                setDraftActiveFilter(activeFilter);
                setDraftAccessFilter(accessFilter);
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
                <th className="px-6 py-3.5 font-medium">User</th>
                <th className="px-6 py-3.5 font-medium">Page access</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyDivideClass}>
              {filteredUsers.length === 0 ? (
                <AdminTableEmpty colSpan={5} message="No users match your search or filters." />
              ) : null}
              {filteredUsers.map((user, index) => {
                const isSelf = session?.adminUserId === user.id;
                return (
                  <tr key={user.id} className={tableRowHoverClass}>
                    <td className={serialCellClass}>{index + 1}</td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {user.name}
                        {isSelf ? (
                          <span className="ml-2 text-xs font-normal text-indigo-600 dark:text-indigo-400">
                            (you)
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="max-w-md px-6 py-4 text-slate-600 dark:text-slate-300">
                      <span className="line-clamp-2 text-sm">{accessSummary(user)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          user.active
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                            : "bg-slate-100 text-slate-600 ring-slate-500/20"
                        }`}
                      >
                        {user.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <RowActions
                        onEdit={() => openEdit(user)}
                        onDelete={() => {
                          if (isSelf) {
                            window.alert("You cannot delete your own account while signed in.");
                            return;
                          }
                          if (!window.confirm(`Remove user ${user.name}?`)) return;
                          void deleteAdminUser(user.id).then((result) => {
                            if (!result.ok) window.alert(result.error);
                          });
                        }}
                        deleteLabel="Delete user"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AdminDataTable>
      </main>

      <FloatingModal
        open={modal !== null}
        onClose={closeModal}
        size="wide"
        title={modal === "edit" ? "Edit user" : "New user"}
        description="Credentials are stored locally for demo only — use real auth in production."
        footer={
          <>
            <button type="button" onClick={closeModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button type="submit" form="admin-user-form" className="btn-primary h-10 px-5">
              Save user
            </button>
          </>
        }
      >
        <form id="admin-user-form" onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <ModalField label="Full name" required>
              <input
                required
                className={modalInputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </ModalField>
            <ModalField label="Email" required>
              <input
                required
                type="email"
                className={modalInputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </ModalField>
          </div>
          <ModalField label="Password" required>
            <input
              required
              type="text"
              autoComplete="new-password"
              className={modalInputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </ModalField>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Account active
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={fullAccess}
              onChange={(e) => setFullAccess(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Full access (all admin pages)
          </label>
          {!fullAccess ? (
            <section>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Allowed pages
                </h3>
                <button
                  type="button"
                  onClick={selectAllPages}
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Select all
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {ADMIN_PAGE_DEFINITIONS.map((page) => {
                  const on = pageIds.includes(page.id);
                  return (
                    <label
                      key={page.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                        on
                          ? "border-indigo-400 bg-indigo-50/80 dark:border-indigo-500 dark:bg-indigo-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => togglePage(page.id)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      {page.label}
                    </label>
                  );
                })}
              </div>
            </section>
          ) : null}
        </form>
      </FloatingModal>
    </>
  );
}