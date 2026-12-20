import "server-only";

import { cookies } from "next/headers";
import { loginAdminWithPasswordInDb } from "@/lib/db/catalog-repository";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/auth/session-cookie";

/** Prefer signed httpOnly cookie; used by Route Handlers. */
export async function requireAdminSession(): Promise<
  { ok: true; email: string; adminUserId: string } | { ok: false; status: number; error: string }
> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  const payload = await verifyAdminToken(token);
  if (payload) {
    return { ok: true, email: payload.email, adminUserId: payload.adminUserId };
  }
  return { ok: false, status: 401, error: "Admin sign-in required." };
}

export async function loginAdminWithPassword(
  email: string,
  password: string,
): Promise<
  | {
      ok: true;
      email: string;
      adminUserId: string;
      name: string;
      fullAccess: boolean;
      pageIds: string[];
    }
  | { ok: false; error: string }
> {
  const result = await loginAdminWithPasswordInDb(email, password);
  if (!result.ok) return result;
  return {
    ok: true,
    email: result.email,
    adminUserId: result.adminUserId,
    name: result.name,
    fullAccess: result.fullAccess,
    pageIds: result.pageIds,
  };
}