import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  createTourOperatorInDb,
  listTravelAgentsFromDb,
} from "@/lib/travel-agents/repository";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const result = await listTravelAgentsFromDb();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ agents: result.agents });
}

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: {
    companyCode?: string;
    companyName?: string;
    classification?: string;
    address?: string | null;
    marketSegmentId?: string | null;
    loginId?: string;
    password?: string;
    portalMarketSegmentId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.companyCode || !body.companyName || !body.classification) {
    return NextResponse.json(
      { error: "companyCode, companyName, and classification are required." },
      { status: 400 },
    );
  }

  const result = await createTourOperatorInDb({
    companyCode: body.companyCode,
    companyName: body.companyName,
    classification: body.classification,
    address: body.address,
    marketSegmentId: body.marketSegmentId,
    loginId: body.loginId,
    password: body.password,
    portalMarketSegmentId: body.portalMarketSegmentId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ agent: result.agent });
}