import "server-only";

import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "tnx_admin_token";
export const AGENT_COOKIE = "tnx_agent_token";

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export type AdminTokenPayload = {
  kind: "admin";
  email: string;
  adminUserId: string;
};

export type AgentTokenPayload = {
  kind: "agent";
  loginId: string;
  tourOperatorId: string;
  agencyName: string;
  marketSegmentId: string | null;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set (min 32 characters) for API auth.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: Omit<AdminTokenPayload, "kind">) {
  return new SignJWT({ ...payload, kind: "admin" as const })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secretKey());
}

export async function signAgentToken(payload: Omit<AgentTokenPayload, "kind">) {
  return new SignJWT({ ...payload, kind: "agent" as const })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifyAdminToken(
  token: string | undefined,
): Promise<AdminTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (payload.kind !== "admin") return null;
    return payload as unknown as AdminTokenPayload;
  } catch {
    return null;
  }
}

export async function verifyAgentToken(
  token: string | undefined,
): Promise<AgentTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (payload.kind !== "agent") return null;
    return payload as unknown as AgentTokenPayload;
  } catch {
    return null;
  }
}

export function adminCookieOptions(maxAgeSeconds = 60 * 60 * 12) {
  return { ...COOKIE_OPTS, maxAge: maxAgeSeconds };
}

export function agentCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return { ...COOKIE_OPTS, maxAge: maxAgeSeconds };
}

export function clearCookieOptions() {
  return { ...COOKIE_OPTS, maxAge: 0 };
}