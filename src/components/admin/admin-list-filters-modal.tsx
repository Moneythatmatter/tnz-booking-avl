"use client";

import type { ReactNode } from "react";
import { ResponsiveFilterShell } from "@/components/ui/responsive-filter-shell";

type Props = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  onClear: () => void;
  onApply: () => void;
  children: ReactNode;
};

export function AdminListFiltersModal({
  open,
  onClose,
  title = "Filters",
  description = "Narrow the list below.",
  onClear,
  onApply,
  children,
}: Props) {
  const footer = (
    <>
      <button type="button" onClick={onClear} className="btn-secondary h-10 px-4 text-sm">
        Clear all
      </button>
      <button
        type="button"
        onClick={() => {
          onApply();
          onClose();
        }}
        className="btn-primary ml-auto h-10 px-5 text-sm"
      >
        Apply
      </button>
    </>
  );

  return (
    <ResponsiveFilterShell
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={footer}
    >
      <div className="space-y-4">{children}</div>
    </ResponsiveFilterShell>
  );
}