/** Strip infra/DB details from errors before showing in the UI. */
export function sanitizeUserFacingError(
  message: string,
  kind: "load" | "save" = "load",
): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return kind === "save"
      ? "Could not save your changes. Please try again."
      : "Could not load data. Please try again.";
  }

  const lower = trimmed.toLowerCase();
  const looksInternal =
    lower.includes("supabase") ||
    lower.includes("postgres") ||
    lower.includes("postgrest") ||
    lower.includes("pgrst") ||
    lower.includes("column ") ||
    lower.includes("relation ") ||
    lower.includes("does not exist") ||
    lower.includes("violates") ||
    lower.includes("constraint") ||
    lower.includes("tour_operators") ||
    lower.includes("tnx_") ||
    lower.includes("room_booking") ||
    lower.includes("user_profiles") ||
    lower.includes("jwt") ||
    lower.includes("service role") ||
    /^[a-z0-9_]+\.[a-z0-9_]+/i.test(trimmed);

  if (looksInternal) {
    return kind === "save"
      ? "Could not save your changes. Please try again."
      : "Could not load data. Please try again.";
  }

  return trimmed;
}