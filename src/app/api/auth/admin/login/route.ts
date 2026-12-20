import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  signAdminToken,
} from "@/lib/auth/session-cookie";
import { loginAdminWithPassword } from "@/lib/auth/require-admin";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required." }, { status: 400 });
  }

  const result = await loginAdminWithPassword(email, password);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const token = await signAdminToken({
    email: result.email,
    adminUserId: result.adminUserId,
  });

  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, adminCookieOptions());

  return NextResponse.json({
    ok: true,
    user: {
      id: result.adminUserId,
      name: result.name,
      email: result.email,
      fullAccess: result.fullAccess,
      pageIds: result.pageIds,
    },
  });
}