import { sanitizeUserFacingError } from "@/lib/client/user-facing-error";

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; error: string; status: number }> {
  try {
    const res = await fetch(path, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      const raw =
        typeof data.error === "string" ? data.error : `Request failed (${res.status})`;
      return {
        ok: false,
        error: sanitizeUserFacingError(raw, res.status >= 500 ? "load" : "save"),
        status: res.status,
      };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Network error.", status: 0 };
  }
}