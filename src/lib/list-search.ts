/** Case-insensitive substring match across optional fields. */
export function matchesSearch(
  query: string,
  ...parts: (string | number | boolean | undefined | null)[]
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return parts.some((p) =>
    String(p ?? "")
      .toLowerCase()
      .includes(q),
  );
}

export function countTruthyFilters(
  entries: { value: unknown; defaultValue: unknown }[],
): number {
  return entries.filter(
    ({ value, defaultValue }) =>
      value !== defaultValue && value !== "" && value !== "all" && value !== null,
  ).length;
}