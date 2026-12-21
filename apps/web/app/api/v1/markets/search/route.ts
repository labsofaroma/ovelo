import { searchQuerySchema } from "@/features/search/schema";
import { searchRows } from "@/features/search/search";
import { getSearchRows } from "@/features/search/server";
import { AppError } from "@/server/errors";
import { errorResponse, parseValue } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/v1/markets/search?q=: the navbar search over the cached catalog snapshot (symbol,
 * company or mint address). Read-only; it never calls a provider for a query and returns no price.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const query = parseValue(
      searchQuerySchema,
      new URL(request.url).searchParams.get("q") ?? "",
    );
    const rows = await getSearchRows();
    if (rows.state !== "ok") throw new AppError("UPSTREAM_UNAVAILABLE");
    return Response.json(searchRows(rows.data, query), {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch (error) {
    return errorResponse(error, { route: "v1/markets/search" });
  }
}
