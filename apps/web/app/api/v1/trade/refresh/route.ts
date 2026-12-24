import { betaDeps } from "@/features/beta/server/deps";
import { assertTradeAccess } from "@/features/beta/server/gate";
import { complianceDeps } from "@/features/compliance/server/deps";
import { refreshRequestSchema } from "@/features/trade/schema";
import { refreshSignedQuote } from "@/features/trade/server/service";
import { keyringFromEnv, openAuthorization } from "@/server/auth/trade";
import { assertTradingOpen } from "@/server/trading-switch";
import { assertSameOrigin, errorResponse, parse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/v1/trade/refresh: `{ authorization }`. Reissues the reviewed unsigned transactions
 * with a fresh blockhash so the wallet signs a trade that can still land. The HMAC authorization
 * is the credential; nothing is signed here.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    assertTradingOpen();
    assertSameOrigin(request);
    const body = await parse(refreshRequestSchema, { maxBytes: 8_192 })(
      request,
    );
    const payload = openAuthorization(body.authorization, keyringFromEnv());
    await assertTradeAccess(request, payload.taker, {
      compliance: complianceDeps(),
      beta: betaDeps(),
    });
    const refreshed = await refreshSignedQuote(body.authorization);
    return Response.json(refreshed, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, { route: "v1/trade/refresh" });
  }
}
