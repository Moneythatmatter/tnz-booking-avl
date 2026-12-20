import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  bookingLogDetail,
  recordAdminActivity,
} from "@/lib/admin-activity-log";
import {
  createBookingInDb,
  listBookingsFromDb,
} from "@/lib/bookings/repository";
import { getRoomNumberFromDb } from "@/lib/db/catalog-repository";
import type { Booking } from "@/lib/types";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const result = await listBookingsFromDb();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ bookings: result.bookings });
}

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: Partial<Booking>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (
    !body.roomId ||
    !body.guestName ||
    !body.checkIn ||
    !body.checkOut ||
    !body.status ||
    body.pax == null
  ) {
    return NextResponse.json(
      { error: "roomId, guestName, checkIn, checkOut, status, and pax are required." },
      { status: 400 },
    );
  }

  if (body.checkOut <= body.checkIn) {
    return NextResponse.json({ error: "checkOut must be after checkIn." }, { status: 400 });
  }

  const result = await createBookingInDb({
    roomId: body.roomId,
    guestName: body.guestName,
    guestEmail: body.guestEmail ?? "",
    nationality: body.nationality,
    remark: body.remark,
    pax: body.pax,
    travelAgentId: body.travelAgentId,
    addOnIds: body.addOnIds,
    checkIn: body.checkIn,
    checkOut: body.checkOut,
    status: body.status,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const roomNumber = await getRoomNumberFromDb(result.booking.roomId);
  const action =
    result.booking.status === "complementary"
      ? "Complementary booking"
      : "Booking created";
  await recordAdminActivity(
    admin.email,
    action,
    bookingLogDetail(roomNumber, result.booking),
  );

  return NextResponse.json({ booking: result.booking });
}