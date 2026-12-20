import { NextResponse } from "next/server";

import { requireAgentSession } from "@/lib/auth/require-agent";
import { listBookingsFromDb } from "@/lib/bookings/repository";
import { listCategoriesFromDb, listRoomsFromDb } from "@/lib/db/catalog-repository";

export async function GET() {
  const agent = await requireAgentSession();
  if (!agent.ok) {
    return NextResponse.json({ error: agent.error }, { status: agent.status });
  }

  const [categoriesRes, roomsRes, bookingsRes] = await Promise.all([
    listCategoriesFromDb(),
    listRoomsFromDb(),
    listBookingsFromDb(),
  ]);

  if (!categoriesRes.ok) {
    return NextResponse.json({ error: categoriesRes.error }, { status: 500 });
  }
  if (!roomsRes.ok) {
    return NextResponse.json({ error: roomsRes.error }, { status: 500 });
  }
  if (!bookingsRes.ok) {
    return NextResponse.json({ error: bookingsRes.error }, { status: 500 });
  }

  return NextResponse.json({
    categories: categoriesRes.categories,
    rooms: roomsRes.rooms,
    bookings: bookingsRes.bookings,
  });
}