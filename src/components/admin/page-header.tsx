import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
  hideDescriptionOnMobile = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  hideDescriptionOnMobile?: boolean;
}) {
  return (
    <header className="sticky top-14 z-10 border-b border-slate-200/80 bg-white/75 px-4 py-4 backdrop-blur-xl sm:px-6 sm:py-5 md:top-0 lg:px-8 lg:py-6 dark:border-slate-800 dark:bg-slate-950/75">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 pr-2">
          <h2 className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600 bg-clip-text text-xl font-semibold tracking-tight text-transparent sm:text-2xl dark:from-white dark:via-slate-200 dark:to-slate-400">
            {title}
          </h2>
          {description ? (
            <p
              className={`mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400 ${
                hideDescriptionOnMobile ? "hidden sm:block" : ""
              }`}
            >
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="admin-header-actions pt-0.5">{action}</div> : null}
      </div>
    </header>
  );
}