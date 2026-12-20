/** Row shape for shared FMR table `tour_operators`. */
export type TourOperatorRow = {
  id: string;
  created_at: string;
  company_code: string;
  company_name: string;
  classification: string;
  address: string | null;
  market_segment_id: string | null;
};

export type TravelAgentAuthRow = {
  tour_operator_id: string;
  login_id: string;
  password_hash: string;
  role: "agent";
  market_segment_id: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

/** Safe API shape — never includes password hashes. */
export type TravelAgentPublic = {
  id: string;
  agencyName: string;
  companyCode: string;
  classification: string;
  address: string | null;
  createdAt: string;
  /** From `tour_operators.market_segment_id` (optional). */
  operatorMarketSegmentId: string | null;
  hasCredentials: boolean;
  loginId: string | null;
  active: boolean;
  /** Operator segment, else portal login segment — for filters and bookings. */
  marketSegmentId: string | null;
  role: "agent" | null;
};