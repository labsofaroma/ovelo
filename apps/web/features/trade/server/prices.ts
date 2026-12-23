import "server-only";
import { z } from "zod";
import { JupiterPriceClient } from "@/lib/sdk/jupiter/price";
import { AppError } from "@/server/errors";
import { fixedFromNumber } from "../../shared/fixed";
import { pricesResponseSchema, type PricesResponse } from "../prices-schema";

/**
 * Fresh token prices, for GET /api/v1/prices?mints=… and for valuing a trade against the caps
 * (features/caps/server/notional.ts). Each price carries its source and observation time; a
 * missing price is omitted, never invented.
 */
export const pricesQuerySchema = z
  .string()
  .transform((value) => value.split(",").filter(Boolean))
  .pipe(
    z
      .array(z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/))
      .min(1)
      .max(12),
  );

export { pricesResponseSchema, type PricesResponse } from "../prices-schema";

const LITE_PRICE_URL = "https://lite-api.jup.ag/price/v3";

function jupiterApiKey(): string | undefined {
  return process.env.JUPITER_API_KEY?.split(",")[0]?.trim() || undefined;
}

/** api.jup.ag needs a key; without one, Jupiter's keyless host (rate-limited) is used. */
function defaultPriceClient(): JupiterPriceClient {
  const apiKey = jupiterApiKey();
  return new JupiterPriceClient(
    apiKey ? { apiKey } : { baseUrl: LITE_PRICE_URL },
  );
}

function retryablePriceError(error: unknown): boolean {
  if (error instanceof TypeError || error instanceof DOMException) return true;
  const status = (error as { statusCode?: unknown }).statusCode;
  return status === 429 || (typeof status === "number" && status >= 500);
}

async function readPrices(
  client: Pick<JupiterPriceClient, "getPrices">,
  mints: readonly string[],
  attempts = 3,
): Promise<Record<string, number>> {
  let last: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await client.getPrices([...mints]);
    } catch (error) {
      last = error;
      if (!retryablePriceError(error) || attempt === attempts - 1) throw error;
      const status = (error as { statusCode?: unknown }).statusCode;
      await new Promise((resolve) =>
        setTimeout(resolve, status === 429 ? 1_500 : 300 * (attempt + 1)),
      );
    }
  }
  throw last;
}

export async function freshPrices(
  mints: readonly string[],
  client?: Pick<JupiterPriceClient, "getPrices">,
  now: () => number = Date.now,
): Promise<PricesResponse> {
  let prices: Record<string, number>;
  try {
    // A keyed 429 will still be a 429 after a sleep. The keyless host is the faster retry.
    prices = await readPrices(
      client ?? defaultPriceClient(),
      mints,
      client || !jupiterApiKey() ? 3 : 1,
    );
  } catch (cause) {
    // Catalog refresh and swaps share the keyed quota. A SOL cap check can use the keyless
    // host when that quota is busy, rather than refusing the order.
    if (client || !jupiterApiKey())
      throw new AppError("UPSTREAM_UNAVAILABLE", {
        detail: "Jupiter price request failed",
        cause,
      });
    try {
      prices = await readPrices(
        new JupiterPriceClient({ baseUrl: LITE_PRICE_URL }),
        mints,
      );
    } catch (fallback) {
      throw new AppError("UPSTREAM_UNAVAILABLE", {
        detail: "Jupiter price request failed",
        cause: fallback,
      });
    }
  }
  return pricesResponseSchema.parse({
    source: "Jupiter Price V3",
    observedAt: new Date(now()).toISOString(),
    prices: mints.flatMap((mint) => {
      const price = fixedFromNumber(prices[mint], 8);
      return price && BigInt(price.raw) > 0n ? [{ mint, price }] : [];
    }),
  });
}
