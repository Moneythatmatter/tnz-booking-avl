import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { createAddOnInDb } from "@/lib/db/catalog-repository";
import type { AddOnChargeType } from "@/lib/types";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: {
    name?: string;
    description?: string;
    price?: number;
    chargeType?: AddOnChargeType;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.name || body.price == null || !body.chargeType) {
    return NextResponse.json(
      { error: "name, price, and chargeType are required." },
      { status: 400 },
    );
  }

  const result = await createAddOnInDb({
    name: body.name,
    description: body.description ?? "",
    price: Number(body.price),
    chargeType: body.chargeType,
    active: body.active,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ addOn: result.addOn });
}