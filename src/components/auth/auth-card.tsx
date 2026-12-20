import type { ReactNode } from "react";
import { TnxLogo } from "@/components/brand/tnx-logo";
import { AuthThemeToggle } from "@/components/auth/auth-theme-toggle";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const shellMax = size === "lg" ? "max-w-lg" : "max-w-md";
  return (
    <div className="mesh-page-bg flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className={`mb-8 flex w-full ${shellMax} justify-end`}>
        <AuthThemeToggle />
      </div>

      <div className={`card-glass w-full ${shellMax} p-8`}>
        <div className="mb-6 flex justify-center">
          <TnxLogo size="lg" showWordmark />
        </div>
        <h1 className="text-center text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h1>
        <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        <div className="mt-8">{children}</div>
        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  );
}