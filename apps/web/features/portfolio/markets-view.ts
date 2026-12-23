import "server-only";
import { after } from "next/server";
import { getMarkets, lastMarketsView } from "../markets/server";
import type { MarketsView } from "../markets/schema";

/**
 * Prices for a portfolio read. A catalog refresh can take most of a minute, and Next holds the
 * route open until a refresh it started or joined finishes, so this never waits for that read.
 * A snapshot already in memory prices the holdings; otherwise the holdings come back unpriced
 * and the catalog starts after the response. The client rereads once prices can be attached.
 */
export async function portfolioMarkets(): Promise<MarketsView | null> {
  const last = lastMarketsView();
  after(() => {
    void getMarkets();
  });
  return last?.view ?? null;
}
