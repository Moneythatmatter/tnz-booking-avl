"use client";

import Image from "next/image";
import Link from "next/link";

export function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-b border-slate-200/80 px-2 py-4 dark:border-slate-800">
        <Link
          href="/admin/dashboard"
          className="rounded-xl outline-none ring-indigo-500 focus-visible:ring-2"
          title="TNX Hotels Admin"
        >
          <Image
            src="/logo.svg"
            alt="TNX Hotels"
            width={36}
            height={36}
            className="rounded-xl"
            priority
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="border-b border-slate-200/80 px-4 py-5 dark:border-slate-800">
      <Link
        href="/admin/dashboard"
        className="flex min-w-0 items-center gap-3 outline-none ring-indigo-500 focus-visible:rounded-lg focus-visible:ring-2"
      >
        <Image
          src="/logo.svg"
          alt=""
          width={38}
          height={38}
          className="shrink-0 rounded-xl"
          priority
        />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
            TNX Hotels
          </p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            Admin portal
          </p>
        </div>
      </Link>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Rooms · bookings · occupancy
      </p>
    </div>
  );
}