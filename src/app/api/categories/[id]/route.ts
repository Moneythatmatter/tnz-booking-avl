import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { deleteCategoryInDb, updateCategoryInDb } from "@/lib/db/catalog-repository";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  let body: { name?: string; description?: string; baseRate?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (body.name === undefined && body.description === undefined && body.baseRate === undefined) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  const result = await updateCategoryInDb(id, {
    name: body.name,
    description: body.description,
    baseRate: body.baseRate,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ category: result.category });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  const result = await deleteCategoryInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}