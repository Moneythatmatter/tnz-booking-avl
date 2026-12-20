import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  AGENT_COOKIE,
  clearCookieOptions,
} from "@/lib/auth/session-cookie";

export async function POST() {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, "", clearCookieOptions());
  jar.set(AGENT_COOKIE, "", clearCookieOptions());
  return NextResponse.json({ ok: true });
}