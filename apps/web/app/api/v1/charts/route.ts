import {
  chartMintSchema,
  chartRangeSchema,
  MIN_CHART_CLOSES,
} from "@/features/markets/chart-ranges";
import { getTokenChart } from "@/features/markets/chart-server";
import { getMarkets } from "@/features/markets/server";
import { AppError } from "@/server/errors";
import { errorResponse, parseValue } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/v1/charts?mint=&range=1d|1w|1m|3m|1y
 * Read-only Jupiter closes for a listed token. The browser never calls the chart provider.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const mint = parseValue(chartMintSchema, params.get("mint") ?? "");
    const range = parseValue(chartRangeSchema, params.get("range") ?? "1d");
    const markets = await getMarkets();
    if (markets.state !== "ok") throw new AppError("UPSTREAM_UNAVAILABLE");
    if (!markets.data.rows.some((row) => row.mint === mint))
      throw new AppError("NOT_FOUND", {
        publicMessage: "That token is not in the catalog.",
      });
    const candles = await getTokenChart(mint, range);
    return Response.json(
      {
        mint,
        range,
        candles: candles.length >= MIN_CHART_CLOSES ? candles : [],
        observedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "private, max-age=60" } },
    );
  } catch (error) {
    return errorResponse(error, { route: "v1/charts" });
  }
}
