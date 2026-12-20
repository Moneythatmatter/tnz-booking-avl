import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { createMarketSegmentInDb } from "@/lib/db/catalog-repository";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: { code?: string; name?: string; description?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.code || !body.name) {
    return NextResponse.json({ error: "code and name are required." }, { status: 400 });
  }

  const result = await createMarketSegmentInDb({
    code: body.code,
    name: body.name,
    description: body.description ?? "",
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ marketSegment: result.marketSegment });
}