"use client";

import { BedDouble, CircleCheck, DoorOpen, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminDataTable, AdminTableEmpty } from "@/components/admin/admin-data-table";
import { AdminFilterField, AdminFilterSelect } from "@/components/admin/admin-filter-field";
import { AdminListFiltersModal } from "@/components/admin/admin-list-filters-modal";
import { AdminListToolbar } from "@/components/admin/admin-list-toolbar";
import { PageHeader } from "@/components/admin/page-header";
import { countTruthyFilters, matchesSearch } from "@/lib/list-search";
import { useDemoStore } from "@/components/providers/demo-store";
import type { Room, RoomStatus } from "@/lib/types";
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

export default function RoomsPage() {
  const { rooms, categories, getCategoryName, addRoom, updateRoom, deleteRoom, setRoomStatus } =
    useDemoStore();

  const [modal, setModal] = useState<ModalMode>(null);
  const [editing, setEditing] = useState<Room | null>(null);
  const [number, setNumber] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [floor, setFloor] = useState("1");
  const [capacity, setCapacity] = useState("2");
  const [status, setStatus] = useState<RoomStatus>("available");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterCategoryId, setFilterCategoryId] = useState("all");
  const [filterStatus, setFilterStatus] = useState<RoomStatus | "all">("all");
  const [draftCategoryId, setDraftCategoryId] = useState("all");
  const [draftStatus, setDraftStatus] = useState<RoomStatus | "all">("all");

  const activeFilterCount = countTruthyFilters([
    { value: filterCategoryId, defaultValue: "all" },
    { value: filterStatus, defaultValue: "all" },
  ]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (
        !matchesSearch(
          search,
          room.number,
          getCategoryName(room.categoryId),
          room.floor,
          room.capacity,
          room.status,
        )
      ) {
        return false;
      }
      if (filterCategoryId !== "all" && room.categoryId !== filterCategoryId) return false;
      if (filterStatus !== "all" && room.status !== filterStatus) return false;
      return true;
    });
  }, [rooms, search, filterCategoryId, filterStatus, getCategoryName]);

  const available = rooms.filter((r) => r.status === "available").length;
  const occupied = rooms.filter((r) => r.status === "occupied").length;

  function openAdd() {
    setEditing(null);
    setNumber("");
    setCategoryId(categories[0]?.id ?? "");
    setFloor("1");
    setCapacity("2");
    setStatus("available");
    setError(null);
    setModal("add");
  }

  function openEdit(room: Room) {
    setEditing(room);
    setNumber(room.number);
    setCategoryId(room.categoryId);
    setFloor(String(room.floor));
    setCapacity(String(room.capacity));
    setStatus(room.status);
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
    const floorNum = Number(floor);
    const cap = Number(capacity);
    if (Number.isNaN(floorNum) || Number.isNaN(cap)) {
      setError("Floor and capacity must be valid numbers.");
      return;
    }
    if (modal === "add") {
      if (categories.length === 0) {
        setError("Create a room category before adding rooms.");
        return;
      }
      if (!categoryId) {
        setError("Select a category.");
        return;
      }
      const result = await addRoom(number, categoryId, floorNum, cap, status);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
      return;
    }
    if (modal === "edit" && editing) {
      const result = await updateRoom(editing.id, {
        number,
        categoryId,
        floor: floorNum,
        capacity: cap,
        status,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      closeModal();
    }
  }

  async function handleDelete(room: Room) {
    if (!window.confirm(`Delete room ${room.number}?`)) return;
    const result = await deleteRoom(room.id);
    if (!result.ok) window.alert(result.error);
  }

  return (
    <>
      <PageHeader
        title="Rooms"
        description="Manage inventory, categories, capacity, and live status."
        hideDescriptionOnMobile
        action={
          <button type="button" onClick={openAdd} className="btn-primary btn-header">
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add room</span>
          </button>
        }
      />

      <main className="admin-main">
        {categories.length === 0 ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            Add a{" "}
            <Link href="/admin/room-categories" className="font-semibold underline">
              room category
            </Link>{" "}
            first, then you can create rooms here.
          </p>
        ) : null}

        <div className="admin-stat-grid-3">
          <StatCard compact label="All rooms" value={rooms.length} icon={BedDouble} tone="indigo" />
          <StatCard compact label="Available" value={available} icon={CircleCheck} tone="emerald" />
          <div className="stat-only-sm">
            <StatCard compact label="Occupied" value={occupied} icon={DoorOpen} tone="amber" />
          </div>
        </div>

        <AdminListFiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          onClear={() => {
            setDraftCategoryId("all");
            setDraftStatus("all");
            setFilterCategoryId("all");
            setFilterStatus("all");
          }}
          onApply={() => {
            setFilterCategoryId(draftCategoryId);
            setFilterStatus(draftStatus);
          }}
        >
          <AdminFilterField label="Category">
            <AdminFilterSelect
              value={draftCategoryId}
              onChange={(e) => setDraftCategoryId(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </AdminFilterSelect>
          </AdminFilterField>
          <AdminFilterField label="Status">
            <AdminFilterSelect
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as RoomStatus | "all")}
            >
              <option value="all">Any status</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
            </AdminFilterSelect>
          </AdminFilterField>
        </AdminListFiltersModal>

        <AdminDataTable
          toolbar={
            <AdminListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search room, category, floor…"
              onOpenFilters={() => {
                setDraftCategoryId(filterCategoryId);
                setDraftStatus(filterStatus);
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
                <th className="px-6 py-3.5 font-medium">Room</th>
                <th className="px-6 py-3.5 font-medium">Category</th>
                <th className="px-6 py-3.5 font-medium">Floor</th>
                <th className="px-6 py-3.5 font-medium">Capacity</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={tableBodyDivideClass}>
              {filteredRooms.length === 0 ? (
                <AdminTableEmpty
                  colSpan={7}
                  message={
                    rooms.length === 0
                      ? categories.length === 0
                        ? "No categories yet — add a room category to start building inventory."
                        : "No rooms yet. Use Add room to create your first room."
                      : "No rooms match your search or filters."
                  }
                />
              ) : null}
              {filteredRooms.map((room, index) => (
                <tr key={room.id} className={tableRowHoverClass}>
                  <td className={serialCellClass}>{index + 1}</td>
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-slate-100">
                    {room.number}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                    {getCategoryName(room.categoryId)}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{room.floor}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                    {room.capacity} guests
                  </td>
                  <td className="px-6 py-4">
                    <RoomStatusSelect
                      status={room.status}
                      onChange={(next) => {
                        if (next === room.status) return;
                        void setRoomStatus(room.id, next);
                      }}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <RowActions onEdit={() => openEdit(room)} onDelete={() => handleDelete(room)} />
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
        title={modal === "edit" ? "Edit room" : "Add room"}
        description="Assign a category, floor, and capacity. Status reflects availability on the floor plan."
        footer={
          <>
            <button type="button" onClick={closeModal} className="btn-secondary h-10 px-4">
              Cancel
            </button>
            <button
              type="submit"
              form="room-form"
              disabled={modal === "add" && categories.length === 0}
              className="btn-primary h-10 px-5 disabled:opacity-60"
            >
              {modal === "edit" ? "Save changes" : "Create room"}
            </button>
          </>
        }
      >
        <form id="room-form" onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}
          {modal === "add" && categories.length === 0 ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Create a{" "}
              <Link href="/admin/room-categories" className="font-semibold underline">
                room category
              </Link>{" "}
              first — every room must belong to a category.
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <ModalField label="Room number">
              <input
                required
                className={modalInputClass}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="e.g. 401"
              />
            </ModalField>
            <ModalField label="Floor">
              <input
                required
                type="number"
                min={0}
                className={modalInputClass}
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
              />
            </ModalField>
          </div>
          <ModalField label="Category">
            <select
              required={categories.length > 0}
              disabled={categories.length === 0}
              className={modalInputClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.length === 0 ? (
                <option value="">No categories yet</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </ModalField>
          <CapacityStatusFields
            capacity={capacity}
            setCapacity={setCapacity}
            status={status}
            setStatus={setStatus}
          />
        </form>
      </FloatingModal>
    </>
  );
}

const statusSelectTone: Record<RoomStatus, string> = {
  available:
    "border-emerald-200 bg-emerald-50/80 text-emerald-800 focus:border-emerald-400 focus:ring-emerald-400/25 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  occupied:
    "border-amber-200 bg-amber-50/80 text-amber-900 focus:border-amber-400 focus:ring-amber-400/25 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  maintenance:
    "border-slate-200 bg-slate-100 text-slate-700 focus:border-slate-400 focus:ring-slate-400/25 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
};

function RoomStatusSelect({
  status,
  onChange,
}: {
  status: RoomStatus;
  onChange: (status: RoomStatus) => void;
}) {
  return (
    <select
      aria-label="Room status"
      className={`h-9 min-w-[9rem] rounded-lg border px-2.5 text-sm font-medium outline-none focus:ring-2 ${statusSelectTone[status]}`}
      value={status}
      onChange={(e) => onChange(e.target.value as RoomStatus)}
    >
      <option value="available">Available</option>
      <option value="occupied">Occupied</option>
      <option value="maintenance">Maintenance</option>
    </select>
  );
}

function CapacityStatusFields({
  capacity,
  setCapacity,
  status,
  setStatus,
}: {
  capacity: string;
  setCapacity: (v: string) => void;
  status: RoomStatus;
  setStatus: (v: RoomStatus) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ModalField label="Capacity (guests)">
        <input
          required
          type="number"
          min={1}
          className={modalInputClass}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />
      </ModalField>
      <ModalField label="Status">
        <select
          className={modalInputClass}
          value={status}
          onChange={(e) => setStatus(e.target.value as RoomStatus)}
        >
          <option value="available">Available</option>
          <option value="occupied">Occupied</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </ModalField>
    </div>
  );
}
