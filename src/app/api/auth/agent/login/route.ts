import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AGENT_COOKIE,
  agentCookieOptions,
  signAgentToken,
} from "@/lib/auth/session-cookie";
import { authenticateTravelAgent } from "@/lib/travel-agents/repository";

export async function POST(request: Request) {
  let body: { loginId?: string; password?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const loginId = (body.loginId ?? body.email ?? "").trim();
  const password = body.password ?? "";

  if (!loginId || !password) {
    return NextResponse.json({ error: "Login ID and password required." }, { status: 400 });
  }

  const result = await authenticateTravelAgent(loginId, password);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const token = await signAgentToken({
    loginId: result.loginId,
    tourOperatorId: result.tourOperatorId,
    agencyName: result.agencyName,
    marketSegmentId: result.marketSegmentId,
  });

  const jar = await cookies();
  jar.set(AGENT_COOKIE, token, agentCookieOptions());

  return NextResponse.json({
    ok: true,
    agent: {
      id: result.tourOperatorId,
      agencyName: result.agencyName,
      email: result.loginId,
      marketSegmentId: result.marketSegmentId,
    },
  });
}