import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin-client";
import { hashPassword } from "@/lib/auth/password";
import type { TourOperatorRow, TravelAgentAuthRow, TravelAgentPublic } from "@/lib/travel-agents/types";

const TOUR_OPERATOR_COLUMNS =
  "id, created_at, company_code, company_name, classification, address, market_segment_id" as const;

async function normalizeOptionalMarketSegmentId(
  segmentId: string | null | undefined,
): Promise<{ ok: true; value: string | null } | { ok: false; error: string }> {
  const trimmed = segmentId?.trim();
  if (!trimmed) return { ok: true, value: null };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tnx_market_segments")
    .select("id")
    .eq("id", trimmed)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Market segment not found." };
  return { ok: true, value: trimmed };
}

const AUTH_SAFE_COLUMNS =
  "tour_operator_id, login_id, role, market_segment_id, active, created_at, updated_at" as const;

function mapPublic(op: TourOperatorRow, auth: Omit<TravelAgentAuthRow, "password_hash"> | null): TravelAgentPublic {
  const operatorMarketSegmentId = op.market_segment_id ?? null;
  const portalSegmentId = auth?.market_segment_id ?? null;
  return {
    id: op.id,
    agencyName: op.company_name,
    companyCode: op.company_code,
    classification: op.classification,
    address: op.address,
    createdAt: op.created_at,
    operatorMarketSegmentId,
    hasCredentials: !!auth,
    loginId: auth?.login_id ?? null,
    active: auth?.active ?? false,
    marketSegmentId: operatorMarketSegmentId ?? portalSegmentId,
    role: auth ? "agent" : null,
  };
}

export async function listTravelAgentsFromDb(): Promise<
  { ok: true; agents: TravelAgentPublic[] } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();

  const { data: operators, error: opError } = await supabase
    .from("tour_operators")
    .select(TOUR_OPERATOR_COLUMNS)
    .order("company_name", { ascending: true });

  if (opError) {
    return { ok: false, error: opError.message };
  }

  const { data: authRows, error: authError } = await supabase
    .from("tnx_travel_agent_auth")
    .select(AUTH_SAFE_COLUMNS);

  if (authError) {
    return { ok: false, error: authError.message };
  }

  const authByOp = new Map(
    (authRows ?? []).map((row) => [
      row.tour_operator_id as string,
      row as Omit<TravelAgentAuthRow, "password_hash">,
    ]),
  );

  const agents = (operators as TourOperatorRow[]).map((op) =>
    mapPublic(op, authByOp.get(op.id) ?? null),
  );

  return { ok: true, agents };
}

export async function createTourOperatorInDb(input: {
  companyCode: string;
  companyName: string;
  classification: string;
  address?: string | null;
  marketSegmentId?: string | null;
  loginId?: string;
  password?: string;
  portalMarketSegmentId?: string;
}): Promise<
  { ok: true; agent: TravelAgentPublic } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const companyCode = input.companyCode.trim();
  const companyName = input.companyName.trim();
  const classification = input.classification.trim();

  if (!companyCode || !companyName || !classification) {
    return {
      ok: false,
      error: "Company code, name, and classification are required.",
    };
  }

  const segmentRes = await normalizeOptionalMarketSegmentId(input.marketSegmentId);
  if (!segmentRes.ok) return segmentRes;

  const { data: inserted, error: insertError } = await supabase
    .from("tour_operators")
    .insert({
      company_code: companyCode,
      company_name: companyName,
      classification,
      address: input.address?.trim() || null,
      market_segment_id: segmentRes.value,
    })
    .select(TOUR_OPERATOR_COLUMNS)
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return { ok: false, error: "A tour operator with that code already exists." };
    }
    return { ok: false, error: insertError.message };
  }

  const op = inserted as TourOperatorRow;
  let auth: Omit<TravelAgentAuthRow, "password_hash"> | null = null;

  const loginId = input.loginId?.trim();
  const password = input.password ?? "";
  const portalSegmentId =
    input.portalMarketSegmentId?.trim() || segmentRes.value || "";

  if (loginId && password) {
    if (!portalSegmentId) {
      await supabase.from("tour_operators").delete().eq("id", op.id);
      return {
        ok: false,
        error: "Market segment is required when creating a portal login.",
      };
    }
    const cred = await createTravelAgentCredentials({
      tourOperatorId: op.id,
      loginId,
      password,
      marketSegmentId: portalSegmentId,
    });
    if (!cred.ok) {
      await supabase.from("tour_operators").delete().eq("id", op.id);
      return cred;
    }
    const { data: authRow } = await supabase
      .from("tnx_travel_agent_auth")
      .select(AUTH_SAFE_COLUMNS)
      .eq("tour_operator_id", op.id)
      .maybeSingle();
    auth = authRow as Omit<TravelAgentAuthRow, "password_hash"> | null;
  }

  return { ok: true, agent: mapPublic(op, auth) };
}

export async function updateTourOperatorInDb(
  tourOperatorId: string,
  input: {
    companyCode?: string;
    companyName?: string;
    classification?: string;
    address?: string | null;
    marketSegmentId?: string | null;
  },
): Promise<
  { ok: true; agent: TravelAgentPublic } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const patch: Record<string, unknown> = {};

  if (input.companyCode !== undefined) {
    const v = input.companyCode.trim();
    if (!v) return { ok: false, error: "Company code cannot be empty." };
    patch.company_code = v;
  }
  if (input.companyName !== undefined) {
    const v = input.companyName.trim();
    if (!v) return { ok: false, error: "Company name cannot be empty." };
    patch.company_name = v;
  }
  if (input.classification !== undefined) {
    const v = input.classification.trim();
    if (!v) return { ok: false, error: "Classification cannot be empty." };
    patch.classification = v;
  }
  if (input.address !== undefined) {
    patch.address = input.address?.trim() || null;
  }
  if (input.marketSegmentId !== undefined) {
    const segmentRes = await normalizeOptionalMarketSegmentId(input.marketSegmentId);
    if (!segmentRes.ok) return segmentRes;
    patch.market_segment_id = segmentRes.value;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "No fields to update." };
  }

  const { data: updated, error } = await supabase
    .from("tour_operators")
    .update(patch)
    .eq("id", tourOperatorId)
    .select(TOUR_OPERATOR_COLUMNS)
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That company code is already in use." };
    }
    return { ok: false, error: error.message };
  }
  if (!updated) return { ok: false, error: "Tour operator not found." };

  const { data: authRow } = await supabase
    .from("tnx_travel_agent_auth")
    .select(AUTH_SAFE_COLUMNS)
    .eq("tour_operator_id", tourOperatorId)
    .maybeSingle();

  return {
    ok: true,
    agent: mapPublic(
      updated as TourOperatorRow,
      authRow as Omit<TravelAgentAuthRow, "password_hash"> | null,
    ),
  };
}

export async function createTravelAgentCredentials(input: {
  tourOperatorId: string;
  loginId: string;
  password: string;
  marketSegmentId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const loginNorm = input.loginId.trim().toLowerCase();

  if (!loginNorm || input.password.length < 8) {
    return { ok: false, error: "Login ID required and password must be at least 8 characters." };
  }

  const { data: existingOp, error: opErr } = await supabase
    .from("tour_operators")
    .select("id")
    .eq("id", input.tourOperatorId)
    .maybeSingle();

  if (opErr) return { ok: false, error: opErr.message };
  if (!existingOp) return { ok: false, error: "Tour operator not found." };

  const passwordHash = await hashPassword(input.password);

  const { error } = await supabase.from("tnx_travel_agent_auth").insert({
    tour_operator_id: input.tourOperatorId,
    login_id: loginNorm,
    password_hash: passwordHash,
    role: "agent",
    market_segment_id: input.marketSegmentId,
    active: true,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That login ID is already in use." };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function updateTravelAgentCredentials(
  tourOperatorId: string,
  input: {
    loginId?: string;
    password?: string;
    marketSegmentId?: string;
    active?: boolean;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const patch: Record<string, unknown> = {};

  if (input.loginId !== undefined) {
    const loginNorm = input.loginId.trim().toLowerCase();
    if (!loginNorm) return { ok: false, error: "Login ID cannot be empty." };
    patch.login_id = loginNorm;
  }
  if (input.password !== undefined) {
    if (input.password.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters." };
    }
    patch.password_hash = await hashPassword(input.password);
  }
  if (input.marketSegmentId !== undefined) {
    patch.market_segment_id = input.marketSegmentId;
  }
  if (input.active !== undefined) {
    patch.active = input.active;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: true };
  }

  const { error, count } = await supabase
    .from("tnx_travel_agent_auth")
    .update(patch, { count: "exact" })
    .eq("tour_operator_id", tourOperatorId);

  if (error) return { ok: false, error: error.message };
  if (count === 0) return { ok: false, error: "No portal login exists for this operator yet." };

  return { ok: true };
}

export async function revokeTravelAgentCredentials(
  tourOperatorId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("tnx_travel_agent_auth")
    .delete()
    .eq("tour_operator_id", tourOperatorId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function authenticateTravelAgent(
  loginId: string,
  password: string,
): Promise<
  | {
      ok: true;
      tourOperatorId: string;
      agencyName: string;
      marketSegmentId: string | null;
      loginId: string;
    }
  | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();
  const loginNorm = loginId.trim().toLowerCase();

  const { data: auth, error: authError } = await supabase
    .from("tnx_travel_agent_auth")
    .select("tour_operator_id, login_id, password_hash, active, market_segment_id")
    .eq("login_id", loginNorm)
    .maybeSingle();

  if (authError) return { ok: false, error: "Sign-in failed." };
  if (!auth || !auth.active) {
    return { ok: false, error: "Invalid login or password." };
  }

  const { verifyPassword } = await import("@/lib/auth/password");
  const valid = await verifyPassword(password, auth.password_hash as string);
  if (!valid) {
    return { ok: false, error: "Invalid login or password." };
  }

  const { data: op, error: opError } = await supabase
    .from("tour_operators")
    .select("id, company_name, market_segment_id")
    .eq("id", auth.tour_operator_id)
    .maybeSingle();

  if (opError || !op) {
    return { ok: false, error: "Account configuration error." };
  }

  return {
    ok: true,
    tourOperatorId: op.id as string,
    agencyName: op.company_name as string,
    marketSegmentId:
      (op.market_segment_id as string | null) ??
      (auth.market_segment_id as string | null) ??
      null,
    loginId: auth.login_id as string,
  };
}