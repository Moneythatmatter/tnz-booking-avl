import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { recordAdminActivity, roomLogDetail } from "@/lib/admin-activity-log";
import { createRoomInDb } from "@/lib/db/catalog-repository";
import type { RoomStatus } from "@/lib/types";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: {
    number?: string;
    categoryId?: string;
    floor?: number;
    capacity?: number;
    status?: RoomStatus;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.number || !body.categoryId || body.floor == null || body.capacity == null) {
    return NextResponse.json(
      { error: "number, categoryId, floor, and capacity are required." },
      { status: 400 },
    );
  }

  const result = await createRoomInDb({
    number: body.number,
    categoryId: body.categoryId,
    floor: Number(body.floor),
    capacity: Number(body.capacity),
    status: body.status,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await recordAdminActivity(
    admin.email,
    "Room added",
    roomLogDetail(result.room),
  );

  return NextResponse.json({ room: result.room });
}