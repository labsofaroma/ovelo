import { liveQuerySchema } from "@/features/live/schema";
import { openLiveStream } from "@/features/live/server/stream";
import { getMarkets, lastMarketsView } from "@/features/markets/server";
import { AppError } from "@/server/errors";
import { errorResponse, parseValue } from "@/server/http";
import { clientIp } from "@/server/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * GET /api/v1/markets/live?mints=a,b&pulse=1: observed token-market figures as they change
 * (Server-Sent Events, features/live). Read-only; every page shares one provider poller.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const query = parseValue(liveQuerySchema, {
      mints: params.get("mints") ?? undefined,
      pulse: params.get("pulse") ?? undefined,
    });
    if (lastMarketsView()) {
      // Reread the cached snapshot (which also starts its refresh) without waiting for it.
      void getMarkets();
    } else if ((await getMarkets()).state !== "ok")
      throw new AppError("UPSTREAM_UNAVAILABLE");
    return openLiveStream(
      query,
      clientIp(request.headers, process.env),
      request.signal,
    );
  } catch (error) {
    return errorResponse(error, { route: "v1/markets/live" });
  }
}
