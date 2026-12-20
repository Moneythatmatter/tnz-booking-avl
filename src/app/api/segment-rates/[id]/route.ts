import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  deleteSegmentRateInDb,
  updateSegmentRateInDb,
} from "@/lib/db/catalog-repository";
import type { RateSeason } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  let body: Partial<{
    marketSegmentId: string;
    season: RateSeason;
    validFrom: string;
    validTo: string;
    amount: number;
  }>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const result = await updateSegmentRateInDb(id, body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ segmentRate: result.segmentRate });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  const result = await deleteSegmentRateInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}