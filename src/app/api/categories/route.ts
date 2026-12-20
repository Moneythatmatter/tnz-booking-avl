import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { createCategoryInDb } from "@/lib/db/catalog-repository";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: { name?: string; description?: string; baseRate?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.name || body.baseRate == null) {
    return NextResponse.json(
      { error: "name and baseRate are required." },
      { status: 400 },
    );
  }

  const result = await createCategoryInDb({
    name: body.name,
    description: body.description ?? "",
    baseRate: Number(body.baseRate),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ category: result.category });
}