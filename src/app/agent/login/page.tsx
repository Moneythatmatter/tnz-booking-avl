"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { saveSession } from "@/lib/auth-session";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100";

export default function AgentLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const emailTrim = email.trim();
    const passTrim = password.trim();
    if (!emailTrim || !passTrim) {
      setError("Enter your login ID and password.");
      return;
    }

    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/auth/agent/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: emailTrim, password: passTrim }),
      });
      const data = (await res.json()) as {
        error?: string;
        agent?: { id: string; agencyName: string; email: string; marketSegmentId: string | null };
      };
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed.");
        setPending(false);
        return;
      }
      const agent = data.agent;
      if (!agent) {
        setError("Sign-in failed.");
        setPending(false);
        return;
      }
      saveSession({
        role: "agent",
        email: agent.email,
        agentId: agent.id,
        displayName: agent.agencyName,
      });
      router.push("/agent/rooms");
    } catch {
      setError("Network error during sign-in.");
      setPending(false);
    }
  }

  return (
    <AuthCard
      size="lg"
      title="Travel agent sign in"
      subtitle="View real-time room availability by category."
    >
      <div className="space-y-4">
        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">Login ID</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="agent@agency.com"
              autoComplete="username"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder="Your password"
              autoComplete="current-password"
            />
          </label>
          <button
            type="submit"
            className="btn-primary h-11 w-full"
            disabled={pending}
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </AuthCard>
  );
}