import type { ReactNode } from "react";

export function AdminDataTable({
  toolbar,
  children,
}: {
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-xl shadow-slate-200/30 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/20">
      {toolbar}
      <div className="overflow-x-auto overscroll-x-contain">{children}</div>
    </div>
  );
}

export function AdminTableEmpty({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
      >
        {message}
      </td>
    </tr>
  );
}