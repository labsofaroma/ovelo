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

/** DexScreener's limit of addresses per request. */
const BATCH = 30;

const batchSchema = z.array(
  z.object({ baseToken: z.object({ address: z.string().min(1) }) }),
);

/** Uncached: the mints of one batch that DexScreener lists no Solana pool for. Throws on failure. */
async function fetchWithoutPool(mints: readonly string[]): Promise<string[]> {
  const response = await fetch(
    `https://api.dexscreener.com/tokens/v1/solana/${mints.map(encodeURIComponent).join(",")}`,
    { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" },
  );
  if (!response.ok) throw new Error(`DexScreener HTTP ${response.status}`);
  const pooled = new Set(
    batchSchema.parse(await response.json()).map((p) => p.baseToken.address),
  );
  return mints.filter((mint) => !pooled.has(mint));
}

/**
 * The mints known to have no pool to chart, for a table of listings. A batch that could not be
 * checked adds nothing (and is never cached), so its rows keep their live chart.
 */
export async function getMintsWithoutPool(
  mints: readonly string[],
): Promise<ReadonlySet<string>> {
  if (upstreamOutageSimulated()) return new Set();
  // Sorted, so the same listings in another order share the cache entry.
  const sorted = [...new Set(mints)].sort();
  const batches = Array.from(
    { length: Math.ceil(sorted.length / BATCH) },
    (_, i) => sorted.slice(i * BATCH, (i + 1) * BATCH),
  );
  const missing = await Promise.all(
    batches.map(async (batch) => {
      try {
        return await unstable_cache(
          () => fetchWithoutPool(batch),
          ["v1-mints-without-pool", "1", ...batch],
          { revalidate: POOLS_REVALIDATE_SECONDS },
        )();
      } catch (error) {
        logger.warn({ err: error, mints: batch.length }, "pool lookup failed");
        return [];
      }
    }),
  );
  return new Set(missing.flat());
}
