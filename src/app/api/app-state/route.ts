import { NextResponse } from "next/server";

import { listBookingsFromDb } from "@/lib/bookings/repository";
import {
  listActivityLogsFromDb,
  listAddOnsFromDb,
  listAdminUsersFromDb,
  listCategoriesFromDb,
  listMarketSegmentsFromDb,
  listRoomsFromDb,
  listSegmentRatesFromDb,
} from "@/lib/db/catalog-repository";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { listTravelAgentsFromDb } from "@/lib/travel-agents/repository";
import type { TravelAgent } from "@/lib/types";
import type { TravelAgentPublic } from "@/lib/travel-agents/types";

function toTravelAgent(agent: TravelAgentPublic): TravelAgent {
  return {
    id: agent.id,
    agencyName: agent.agencyName,
    contactName: agent.companyCode,
    email: agent.loginId ?? "",
    password: "",
    phone: "",
    marketSegmentId: agent.marketSegmentId ?? "",
    /** Bookable tour operator — portal login `active` is separate on travel agents admin. */
    active: true,
    createdAt: agent.createdAt,
  };
}

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const [
    categoriesRes,
    roomsRes,
    bookingsRes,
    marketSegmentsRes,
    segmentRatesRes,
    addOnsRes,
    activityLogsRes,
    adminUsersRes,
    travelAgentsRes,
  ] = await Promise.all([
    listCategoriesFromDb(),
    listRoomsFromDb(),
    listBookingsFromDb(),
    listMarketSegmentsFromDb(),
    listSegmentRatesFromDb(),
    listAddOnsFromDb(),
    listActivityLogsFromDb(),
    listAdminUsersFromDb(),
    listTravelAgentsFromDb(),
  ]);

  const failed =
    categoriesRes.ok === false
      ? categoriesRes
      : roomsRes.ok === false
        ? roomsRes
        : bookingsRes.ok === false
          ? bookingsRes
          : marketSegmentsRes.ok === false
            ? marketSegmentsRes
            : segmentRatesRes.ok === false
              ? segmentRatesRes
              : addOnsRes.ok === false
                ? addOnsRes
                : activityLogsRes.ok === false
                  ? activityLogsRes
                  : adminUsersRes.ok === false
                    ? adminUsersRes
                    : travelAgentsRes.ok === false
                      ? travelAgentsRes
                      : null;

  if (failed) {
    return NextResponse.json({ error: failed.error }, { status: 500 });
  }

  return NextResponse.json({
    categories: categoriesRes.ok ? categoriesRes.categories : [],
    rooms: roomsRes.ok ? roomsRes.rooms : [],
    bookings: bookingsRes.ok ? bookingsRes.bookings : [],
    marketSegments: marketSegmentsRes.ok ? marketSegmentsRes.marketSegments : [],
    segmentRates: segmentRatesRes.ok ? segmentRatesRes.segmentRates : [],
    addOns: addOnsRes.ok ? addOnsRes.addOns : [],
    activityLogs: activityLogsRes.ok ? activityLogsRes.activityLogs : [],
    adminUsers: adminUsersRes.ok ? adminUsersRes.adminUsers : [],
    travelAgents: travelAgentsRes.ok
      ? travelAgentsRes.agents.map(toTravelAgent)
      : [],
  });
}