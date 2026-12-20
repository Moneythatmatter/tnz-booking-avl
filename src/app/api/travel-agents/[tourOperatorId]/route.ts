import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { updateTourOperatorInDb } from "@/lib/travel-agents/repository";

type RouteContext = { params: Promise<{ tourOperatorId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { tourOperatorId } = await context.params;
  let body: {
    companyCode?: string;
    companyName?: string;
    classification?: string;
    address?: string | null;
    marketSegmentId?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const result = await updateTourOperatorInDb(tourOperatorId, body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ agent: result.agent });
}