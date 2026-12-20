const SESSION_KEY = "tnx-session";

export type AuthSession = {
  role: "admin" | "agent";
  email: string;
  agentId?: string;
  adminUserId?: string;
  displayName?: string;
  fullAccess?: boolean;
  pageIds?: string[];
};

export function loadSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
}