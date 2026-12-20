import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  createTravelAgentCredentials,
  revokeTravelAgentCredentials,
  updateTravelAgentCredentials,
} from "@/lib/travel-agents/repository";

type RouteContext = { params: Promise<{ tourOperatorId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { tourOperatorId } = await context.params;
  let body: { loginId?: string; password?: string; marketSegmentId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.loginId || !body.password || !body.marketSegmentId) {
    return NextResponse.json(
      { error: "loginId, password, and marketSegmentId are required." },
      { status: 400 },
    );
  }

  const result = await createTravelAgentCredentials({
    tourOperatorId,
    loginId: body.loginId,
    password: body.password,
    marketSegmentId: body.marketSegmentId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { tourOperatorId } = await context.params;
  let body: {
    loginId?: string;
    password?: string;
    marketSegmentId?: string;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const result = await updateTravelAgentCredentials(tourOperatorId, body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { tourOperatorId } = await context.params;
  const result = await revokeTravelAgentCredentials(tourOperatorId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}