import type { AdminUser } from "@/lib/types";

/** Client-side admin login must use `/api/auth/admin/login` (hashed passwords in DB). */
export function authenticateAdmin(
  _email: string,
  _password: string,
): { ok: true; user: AdminUser } | { ok: false; error: string } {
  return { ok: false, error: "Use the admin sign-in page." };
}