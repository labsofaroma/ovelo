import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import {
  getMainnetCatalog,
  getMainnetMarkets,
  type MarketOptions,
} from "@/lib/sdk/markets";
import { tryGetEnv } from "@/server/env";
import {
  load,
  offlineFetch,
  upstreamOutageSimulated,
  type Loaded,
} from "../shared/upstream";
import { findRow } from "./filter";
import { toMarketsView } from "./normalize";
import { marketsViewSchema, type MarketRow, type MarketsView } from "./schema";

/** Data-cache tag. `revalidateTag(MARKETS_TAG)` (see app/api/v1/revalidate) refreshes every page. */
export const MARKETS_TAG = "v1:markets";
/** Seconds a snapshot is served before a background refresh (stale-while-revalidate). */
export const MARKETS_REVALIDATE_SECONDS = 120;

function marketOptions(): MarketOptions {
  const env = tryGetEnv();
  const server = env.ok ? env.env.server : undefined;
  return {
    jupiterApiKey: server?.JUPITER_API_KEY,
    pythApiKey: server?.PYTH_API_KEY,
    ...(upstreamOutageSimulated() ? { fetcher: offlineFetch } : {}),
  };
}

/** Uncached loader: lib/sdk → zod-validated view. Throws on an unusable snapshot. */
export async function fetchMarketsView(
  options: MarketOptions = marketOptions(),
): Promise<MarketsView> {
  return toMarketsView(await getMainnetMarkets(options));
}

/**
 * Issuer listings only. A quote needs the mint, halt and basket membership; Jupiter prices can
 * follow. This returns in the catalog's own budget instead of the full snapshot deadline.
 */
export async function issuerCatalogView(): Promise<MarketsView> {
  return marketsViewSchema.parse(
    toMarketsView(
      await getMainnetCatalog(
        upstreamOutageSimulated() ? { fetcher: offlineFetch } : marketOptions(),
      ),
    ),
  );
}

/**
 * One refresh at a time per process. Every page (markets, baskets, stock, builder) reads the same
 * snapshot; when the cache misses or expires, concurrent callers share the in-flight refresh
 * instead of each starting one. Parallel refreshes split the Jupiter quota (5 requests per 10 s
 * on the free tier) and all came back mostly unpriced. Kept on globalThis so separate route
 * bundles in one process share it too.
 */
const INFLIGHT_KEY = "__oveloMarketsRefresh";
function sharedRefresh(): Promise<MarketsView> {
  const slot = globalThis as unknown as Record<
    string,
    Promise<MarketsView> | undefined
  >;
  const running = slot[INFLIGHT_KEY];
  if (running) return running;
  const next = fetchMarketsView().finally(() => {
    slot[INFLIGHT_KEY] = undefined;
  });
  slot[INFLIGHT_KEY] = next;
  return next;
}

/** Without one of these, its stocks and every basket that holds them look unlisted and unbuyable. */
const REQUIRED_CATALOGS = [
  "xStocks issuer catalog",
  "PreStocks issuer catalog",
];
/** How long an incomplete refresh is reused before the issuers are asked again. */
const INCOMPLETE_HOLD_MS = 30_000;

/** Thrown inside the data cache so an incomplete snapshot never replaces the last complete one. */
class IncompleteMarketsError extends Error {
  constructor(readonly view: MarketsView) {
    super("an issuer catalog is missing from the market snapshot");
    this.name = "IncompleteMarketsError";
  }
}

let held: { error: IncompleteMarketsError; until: number } | null = null;
export function resetIncompleteHoldForTests(): void {
  held = null;
}

async function completeRefresh(): Promise<MarketsView> {
  if (held && held.until > Date.now()) throw held.error;
  const view = await sharedRefresh();
  if (REQUIRED_CATALOGS.every((source) => view.sources.includes(source))) {
    held = null;
    return view;
  }
  held = {
    error: new IncompleteMarketsError(view),
    until: Date.now() + INCOMPLETE_HOLD_MS,
  };
  throw held.error;
}

/** With no complete snapshot cached yet, the incomplete one (labelled partial) beats none. */
async function completeOrPartial(): Promise<MarketsView> {
  try {
    return await cachedMarketsView();
  } catch (error) {
    if (error instanceof IncompleteMarketsError) return error.view;
    throw error;
  }
}

/**
 * Next data cache (AUDIT M-9: no disk-cache module). A thrown load is never cached, so an outage
 * keeps serving the last good snapshot with its ORIGINAL `asOf`; the UI then labels it stale.
 */
const cachedMarketsView = unstable_cache(
  () => completeRefresh(),
  ["v1-markets-view", "2"],
  { tags: [MARKETS_TAG], revalidate: MARKETS_REVALIDATE_SECONDS },
);

/**
 * The last snapshot any page or route of this process read, for readers that must not wait for a
 * refresh (features/search, features/live). On globalThis for the same reason as the refresh above.
 */
const LAST_VIEW_KEY = "__oveloLastMarketsView";
type LastView = { view: MarketsView; readAt: number };
const lastViewSlot = globalThis as unknown as Record<
  string,
  LastView | undefined
>;
export function lastMarketsView(): LastView | null {
  return lastViewSlot[LAST_VIEW_KEY] ?? null;
}

export function resetLastMarketsViewForTests(): void {
  lastViewSlot[LAST_VIEW_KEY] = undefined;
}

export async function getMarkets(): Promise<Loaded<MarketsView>> {
  const markets = await loadMarkets();
  if (markets.state === "ok")
    lastViewSlot[LAST_VIEW_KEY] = { view: markets.data, readAt: Date.now() };
  return markets;
}

async function loadMarkets(): Promise<Loaded<MarketsView>> {
  return load("markets", async () =>
    // Re-parse: the cache is JSON and outlives deploys, so its shape is untrusted too. The
    // outage switch bypasses the cache so the unavailable state is deterministic.
    marketsViewSchema.parse(
      await (upstreamOutageSimulated()
        ? fetchMarketsView()
        : completeOrPartial()),
    ),
  );
}

export type AssetLookup =
  | { state: "ok"; row: MarketRow; view: MarketsView }
  | { state: "not-found" }
  | Extract<Loaded<MarketsView>, { state: "unavailable" }>;

/** Resolve a /stock/[symbol] segment against the cached catalog. */
export async function getAsset(symbolOrMint: string): Promise<AssetLookup> {
  const last = lastMarketsView();
  const remembered = last ? findRow(last.view.rows, symbolOrMint) : undefined;
  // A catalog refresh can take most of a minute, and Next holds the page open until it finishes.
  // A snapshot that already names the listing's exchange can answer now; the refresh follows.
  if (last && remembered && "underlyingMic" in remembered) {
    after(() => {
      void getMarkets();
    });
    return { state: "ok", row: remembered, view: last.view };
  }
  if (
    last &&
    !remembered &&
    last.view.rows.every((row) => "underlyingMic" in row)
  ) {
    after(() => {
      void getMarkets();
    });
    return { state: "not-found" };
  }
  const markets = await getMarkets();
  if (markets.state !== "ok") {
    if (last && remembered)
      return { state: "ok", row: remembered, view: last.view };
    return markets;
  }
  const row = findRow(markets.data.rows, symbolOrMint);
  return row
    ? { state: "ok", row, view: markets.data }
    : { state: "not-found" };
}
