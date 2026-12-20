import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { createSegmentRateInDb } from "@/lib/db/catalog-repository";
import type { RateSeason } from "@/lib/types";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: {
    marketSegmentId?: string;
    season?: RateSeason;
    validFrom?: string;
    validTo?: string;
    amount?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (
    !body.marketSegmentId ||
    !body.season ||
    !body.validFrom ||
    !body.validTo ||
    body.amount == null
  ) {
    return NextResponse.json(
      {
        error:
          "marketSegmentId, season, validFrom, validTo, and amount are required.",
      },
      { status: 400 },
    );
  }

  const result = await createSegmentRateInDb({
    marketSegmentId: body.marketSegmentId,
    season: body.season,
    validFrom: body.validFrom,
    validTo: body.validTo,
    amount: Number(body.amount),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ segmentRate: result.segmentRate });
}