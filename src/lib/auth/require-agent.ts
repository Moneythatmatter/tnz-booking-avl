import "server-only";

import { cookies } from "next/headers";
import { AGENT_COOKIE, verifyAgentToken } from "@/lib/auth/session-cookie";

/** Prefer signed httpOnly cookie; used by Route Handlers. */
export async function requireAgentSession(): Promise<
  | {
      ok: true;
      loginId: string;
      tourOperatorId: string;
      agencyName: string;
      marketSegmentId: string | null;
    }
  | { ok: false; status: number; error: string }
> {
  const jar = await cookies();
  const token = jar.get(AGENT_COOKIE)?.value;
  const payload = await verifyAgentToken(token);
  if (!payload) {
    return { ok: false, status: 401, error: "Agent sign-in required." };
  }
  return {
    ok: true,
    loginId: payload.loginId,
    tourOperatorId: payload.tourOperatorId,
    agencyName: payload.agencyName,
    marketSegmentId: payload.marketSegmentId,
  };
}