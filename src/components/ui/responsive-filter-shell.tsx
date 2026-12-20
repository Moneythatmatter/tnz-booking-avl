"use client";

import type { ReactNode } from "react";
import { useMinMd } from "@/hooks/use-min-md";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FloatingModal } from "@/components/ui/floating-modal";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
  compact?: boolean;
  insetLeft?: string;
  modalSize?: "default" | "wide" | "xl" | "2xl";
};

/** Bottom sheet on phone; centered floating dialog on md+ viewports. */
export function ResponsiveFilterShell({
  open,
  onClose,
  title,
  description,
  footer,
  children,
  compact = true,
  insetLeft,
  modalSize = "default",
}: Props) {
  const isDesktop = useMinMd();

  if (!open) return null;

  if (isDesktop) {
    return (
      <FloatingModal
        open={open}
        onClose={onClose}
        title={title}
        description={description}
        size={modalSize}
        footer={
          footer ? (
            <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:justify-between">
              {footer}
            </div>
          ) : undefined
        }
      >
        {children}
      </FloatingModal>
    );
  }

  return (
    <BottomSheet
      compact={compact}
      insetLeft={insetLeft}
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={footer}
    >
      {children}
    </BottomSheet>
  );
}