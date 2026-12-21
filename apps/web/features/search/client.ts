import { searchResponseSchema, type SearchResponse } from "./schema";

/** Reads the search route; throws when it is unavailable or its answer is malformed. */
export async function fetchSearch(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const response = await fetch(
    `/api/v1/markets/search?q=${encodeURIComponent(query)}`,
    { signal },
  );
  if (!response.ok) throw new Error(`search HTTP ${response.status}`);
  return searchResponseSchema.parse(await response.json());
}
