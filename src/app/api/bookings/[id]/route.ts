import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  bookingLogDetail,
  bookingPatchLogAction,
  recordAdminActivity,
} from "@/lib/admin-activity-log";
import {
  deleteBookingInDb,
  getBookingByIdInDb,
  updateBookingInDb,
} from "@/lib/bookings/repository";
import { getRoomNumberFromDb } from "@/lib/db/catalog-repository";
import type { Booking } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  let body: Partial<Booking>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (
    body.checkIn &&
    body.checkOut &&
    body.checkOut <= body.checkIn
  ) {
    return NextResponse.json({ error: "checkOut must be after checkIn." }, { status: 400 });
  }

  const result = await updateBookingInDb(id, body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const roomNumber = await getRoomNumberFromDb(result.booking.roomId);
  await recordAdminActivity(
    admin.email,
    bookingPatchLogAction(body),
    bookingLogDetail(roomNumber, result.booking),
  );

  return NextResponse.json({ booking: result.booking });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const { id } = await context.params;
  const existing = await getBookingByIdInDb(id);
  const result = await deleteBookingInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (existing.ok) {
    const roomNumber = await getRoomNumberFromDb(existing.booking.roomId);
    await recordAdminActivity(
      admin.email,
      "Booking removed",
      bookingLogDetail(roomNumber, existing.booking),
    );
  }

  return NextResponse.json({ ok: true });
}