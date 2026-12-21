import "server-only";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { logger } from "@/server/logger";
import { upstreamOutageSimulated } from "../shared/upstream";

export const POOLS_REVALIDATE_SECONDS = 600;
const TIMEOUT_MS = 2_500;

const pairsSchema = z.array(z.object({ pairAddress: z.string().min(1) }));

/** Uncached: does DexScreener list at least one Solana pool for this mint? Throws on failure. */
export async function fetchHasPool(
  mint: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const response = await fetcher(
    `https://api.dexscreener.com/token-pairs/v1/solana/${encodeURIComponent(mint)}`,
    { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" },
  );
  if (!response.ok) throw new Error(`DexScreener HTTP ${response.status}`);
  return pairsSchema.parse(await response.json()).length > 0;
}

/**
 * Whether the token has a pool to chart. `null` means "could not check" (never cached): the page
 * then keeps the live chart instead of claiming that there is no pool.
 */
export async function getHasPool(mint: string): Promise<boolean | null> {
  if (upstreamOutageSimulated()) return null;
  try {
    return await unstable_cache(
      () => fetchHasPool(mint),
      ["v1-stock-has-pool", "1", mint],
      { revalidate: POOLS_REVALIDATE_SECONDS },
    )();
  } catch (error) {
    logger.warn({ err: error, mint }, "pool lookup failed");
    return null;
  }
}
