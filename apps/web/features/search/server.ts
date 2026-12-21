import "server-only";
import { after } from "next/server";
import { getMarkets, lastMarketsView } from "../markets/server";
import type { MarketRow } from "../markets/schema";
import type { Loaded } from "../shared/upstream";

/** Reread the snapshot after this long; the read itself starts a refresh when it is stale. */
const REREAD_MS = 30_000;
let rereading = false;

/**
 * The listings to search, without ever waiting for a catalog refresh. Next holds a route's
 * response open until the cache refresh it started (or joined) is done, which can take a minute,
 * so a request answers from the snapshot in memory and rereads the cache after its response. The
 * results carry no price; the stock page they open reads its own data.
 */
export async function getSearchRows(): Promise<Loaded<MarketRow[]>> {
  const last = lastMarketsView();
  if (last) {
    if (!rereading && Date.now() - last.readAt > REREAD_MS) {
      rereading = true;
      after(async () => {
        try {
          await getMarkets();
        } finally {
          rereading = false;
        }
      });
    }
    return { state: "ok", data: last.view.rows };
  }
  // The first read of this process has nothing older to show.
  const markets = await getMarkets();
  return markets.state === "ok"
    ? { state: "ok", data: markets.data.rows }
    : markets;
}
