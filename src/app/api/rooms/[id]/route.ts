import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/auth/require-admin";
import { recordAdminActivity, roomLogDetail } from "@/lib/admin-activity-log";
import {
  deleteRoomInDb,
  getRoomNumberFromDb,
  updateRoomInDb,
} from "@/lib/db/catalog-repository";
import type { Room } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  let body: Partial<Pick<Room, "number" | "categoryId" | "floor" | "capacity" | "status">>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const result = await updateRoomInDb(id, body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const action = body.status ? "Room status" : "Room updated";
  await recordAdminActivity(
    admin.email,
    action,
    roomLogDetail(result.room, body),
  );

  return NextResponse.json({ room: result.room });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  const roomNumber = await getRoomNumberFromDb(id);
  const result = await deleteRoomInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await recordAdminActivity(
    admin.email,
    "Room removed",
    roomNumber ? `Room ${roomNumber}` : `Room id ${id}`,
  );

  return NextResponse.json({ ok: true });
}