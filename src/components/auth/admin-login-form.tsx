"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { firstAllowedHref } from "@/lib/admin-access";
import { saveSession } from "@/lib/auth-session";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@tnxhotels.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);

    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: {
          id: string;
          name: string;
          email: string;
          fullAccess: boolean;
          pageIds: string[];
        };
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Could not establish secure session.");
        setPending(false);
        return;
      }

      const user = data.user;
      saveSession({
        role: "admin",
        email: user.email,
        adminUserId: user.id,
        displayName: user.name,
        fullAccess: user.fullAccess,
        pageIds: user.pageIds,
      });
      router.push(firstAllowedHref(user.fullAccess, user.pageIds));
    } catch {
      setError("Network error during sign-in.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      <label className="block text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-300">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@tnxhotels.com"
          className={inputClass}
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-300">Password</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={pending} className="btn-primary h-11 w-full disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}