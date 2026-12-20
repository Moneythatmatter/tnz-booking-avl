import type { TravelAgent } from "@/lib/types";
import type { TravelAgentPublic } from "@/lib/travel-agents/types";

/** Maps API records into demo-store `TravelAgent` shape (no password). */
export function toTravelAgent(row: TravelAgentPublic, fallbackSegmentId: string): TravelAgent {
  return {
    id: row.id,
    agencyName: row.agencyName,
    contactName: row.companyCode,
    email: row.loginId ?? "",
    password: "",
    phone: row.address ?? "",
    marketSegmentId: row.marketSegmentId ?? fallbackSegmentId,
    active: row.hasCredentials && row.active,
    createdAt: row.createdAt,
  };
}