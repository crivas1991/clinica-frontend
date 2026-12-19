/**
 * Reads list filters from the page's searchParams: only non-empty strings, and "all" (the value
 * of the "Todos" option in the filter selects) counts as no filter.
 */
export function pickFilters<K extends string>(
  params: Record<string, string | string[] | undefined>,
  keys: readonly K[],
): Partial<Record<K, string>> {
  const result: Partial<Record<K, string>> = {};
  for (const key of keys) {
    const value = params[key];
    if (typeof value === "string" && value.trim() !== "" && value !== "all") result[key] = value.trim();
  }
  return result;
}
