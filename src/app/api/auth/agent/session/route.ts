import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AGENT_COOKIE, verifyAgentToken } from "@/lib/auth/session-cookie";

export async function GET() {
  const jar = await cookies();
  const token = jar.get(AGENT_COOKIE)?.value;
  const payload = await verifyAgentToken(token);

  if (!payload) {
    return NextResponse.json({ agent: null }, { status: 401 });
  }

  return NextResponse.json({
    agent: {
      id: payload.tourOperatorId,
      agencyName: payload.agencyName,
      email: payload.loginId,
      marketSegmentId: payload.marketSegmentId,
    },
  });
}