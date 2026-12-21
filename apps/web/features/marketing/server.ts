import "server-only";
import { z } from "zod";
import { logger } from "@/server/logger";
import { liveFeed } from "../live/server/feed";
import { pulseFromRows } from "../markets/normalize";
import { DECIMALS, type MarketRow } from "../markets/schema";
import { getMarkets } from "../markets/server";
import { fixedFromNumber } from "../shared/fixed";
import { STALE_AFTER_MS } from "../shared/freshness";
import { upstreamOutageSimulated } from "../shared/upstream";
import { getResearch } from "../stock/server";
import {
  toLandingMarket,
  type Candle,
  type LandingCharts,
  type LandingMarket,
  type LandingResearch,
} from "./live";

/** GeckoTerminal's public API (no key): each token's main pool and closes. */
const GECKO = "https://api.geckoterminal.com/api/v2/networks/solana";
const TIMEOUT_MS = 5_000;
const POOL_MAX_AGE_MS = 6 * 3_600_000;
/** A held chart is asked for again after this long; live prices continue it meanwhile. */
export const CHART_REFRESH_MS = 10 * 60_000;
const DAY_MS = 86_400_000;
const CANDLE_MINUTES = 15;
/** Fewer trades than this in a day do not make a chart. */
export const MIN_CANDLES = 8;
const RESEARCH_CLOSES = 252;

const poolsSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({ address: z.string() }),
      relationships: z.object({
        top_pools: z.object({ data: z.array(z.object({ id: z.string() })) }),
      }),
    }),
  ),
});
const ohlcvSchema = z.object({
  data: z.object({
    attributes: z.object({
      ohlcv_list: z.array(z.array(z.number()).min(5)),
    }),
  }),
});

async function gecko(path: string, fetcher: typeof fetch): Promise<unknown> {
  const response = await fetcher(`${GECKO}${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GeckoTerminal HTTP ${response.status}`);
  return response.json();
}

/** The most liquid pool of each mint, in one request. */
export async function fetchMainPools(
  mints: readonly string[],
  fetcher: typeof fetch = fetch,
): Promise<Record<string, string>> {
  const { data } = poolsSchema.parse(
    await gecko(`/tokens/multi/${mints.join(",")}?include=top_pools`, fetcher),
  );
  return Object.fromEntries(
    data.flatMap(({ attributes, relationships }) => {
      const id = relationships.top_pools.data[0]?.id;
      return id ? [[attributes.address, id.replace(/^solana_/, "")]] : [];
    }),
  );
}

/** The last 24h of 15-minute closes, oldest first. Intervals without a trade stay absent. */
export async function fetchCandles(
  pool: string,
  mint: string,
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<Candle[]> {
  const limit = DAY_MS / (CANDLE_MINUTES * 60_000);
  const { data } = ohlcvSchema.parse(
    await gecko(
      `/pools/${pool}/ohlcv/minute?aggregate=${CANDLE_MINUTES}&limit=${limit}&currency=usd&token=${mint}`,
      fetcher,
    ),
  );
  return data.attributes.ohlcv_list
    .flatMap((bar) => {
      // A close is observed at the end of its interval; the running one is as of now.
      const t = Math.min(bar[0]! * 1_000 + CANDLE_MINUTES * 60_000, now);
      const c = fixedFromNumber(bar[4], DECIMALS.price);
      return c && BigInt(c.raw) > 0n && t >= now - DAY_MS ? [{ t, c }] : [];
    })
    .sort((a, b) => a.t - b.t);
}

/**
 * Charts live in this process and are refreshed by one paced queue, whoever is watching. The
 * keyless allowance is a handful of requests at once and then about ten a minute; past it every
 * request is refused, so visitors must never decide how many are sent.
 */
const BURST = 3;
export const PACE_MS = 8_000;
/** After a refusal or an outage nothing is sent for this long; after a few in a row, the run ends. */
export const COOL_DOWN_MS = 30_000;
const MAX_FAILURES = 3;
/** How long one page waits for charts that are still on their way. */
const WAIT_MS = 3_500;
/** A chart older than this is dropped, not shown as the last 24 hours. */
const MAX_AGE_MS = 60 * 60_000;

type Held = { candles: Candle[]; at: number };
type ChartStore = {
  pools: Map<string, { pool: string | null; at: number }>;
  held: Map<string, Held>;
  /** Mints waiting for a chart, in the order they were asked for. */
  queue: Set<string>;
  running: Promise<void> | null;
  tokens: number;
  filledAt: number;
};
const emptyStore = (): ChartStore => ({
  pools: new Map(),
  held: new Map(),
  queue: new Set(),
  running: null,
  tokens: BURST,
  filledAt: Date.now(),
});
let store = emptyStore();
export function resetLandingForTests(): void {
  store = emptyStore();
}

/** Resolves when the next provider request may be sent. */
async function turn(from: ChartStore): Promise<void> {
  for (;;) {
    const earned = Math.floor((Date.now() - from.filledAt) / PACE_MS);
    if (earned > 0) {
      from.tokens = Math.min(BURST, from.tokens + earned);
      from.filledAt += earned * PACE_MS;
    }
    if (from.tokens > 0) {
      from.tokens -= 1;
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, from.filledAt + PACE_MS - Date.now()).unref?.();
    });
  }
}

/** Pools for every queued mint in one request, then one request per chart. */
async function refresh(from: ChartStore): Promise<void> {
  const old = Date.now() - POOL_MAX_AGE_MS;
  const unknown = [...from.queue].filter(
    (mint) => (from.pools.get(mint)?.at ?? 0) < old,
  );
  if (unknown.length) {
    await turn(from);
    const pools = await fetchMainPools(unknown);
    for (const mint of unknown)
      from.pools.set(mint, { pool: pools[mint] ?? null, at: Date.now() });
  }
  for (const mint of from.queue) {
    const pool = from.pools.get(mint)?.pool;
    // Queued after the pools were asked for: the next round looks its pool up.
    if (pool === undefined) continue;
    if (pool) await turn(from);
    const candles = pool ? await fetchCandles(pool, mint) : [];
    from.held.set(mint, { candles, at: Date.now() });
    from.queue.delete(mint);
  }
}

async function drain(from: ChartStore): Promise<void> {
  let failures = 0;
  while (from.queue.size)
    try {
      await refresh(from);
      failures = 0;
    } catch (error) {
      failures += 1;
      from.tokens = 0;
      from.filledAt = Date.now() + COOL_DOWN_MS - PACE_MS;
      if (failures === 1)
        logger.warn({ err: error }, "landing charts refresh failed");
      if (failures >= MAX_FAILURES) from.queue.clear();
    }
  from.running = null;
}

export async function getLandingMarket(): Promise<LandingMarket | null> {
  const markets = await getMarkets();
  if (markets.state !== "ok") return null;
  // The stream may know more than the snapshot (or have prices that a partial snapshot lacks).
  const rows = liveFeed().freshRows(STALE_AFTER_MS.tokenPrice);
  return toLandingMarket(
    rows ? { ...markets.data, rows, pulse: pulseFromRows(rows) } : markets.data,
  );
}

/**
 * 24h closes for the board: what is held, after a short wait for what is missing. A token whose
 * chart is not there yet is left out (the page asks again, see ChartsRefresh).
 */
export async function getLandingCharts(
  mints: readonly string[],
): Promise<LandingCharts> {
  if (upstreamOutageSimulated() || !mints.length) return {};
  const from = store;
  const fresh = Date.now() - CHART_REFRESH_MS;
  for (const mint of mints)
    if ((from.held.get(mint)?.at ?? 0) < fresh) from.queue.add(mint);
  if (from.queue.size) from.running ??= drain(from);
  const missing = () => mints.some((mint) => !from.held.has(mint));
  const until = Date.now() + WAIT_MS;
  while (missing() && from.running && Date.now() < until)
    await Promise.race([
      from.running,
      new Promise((resolve) => setTimeout(resolve, 150)),
    ]);
  const oldest = Date.now() - MAX_AGE_MS;
  return Object.fromEntries(
    mints.flatMap((mint) => {
      const held = from.held.get(mint);
      return held && held.at > oldest && held.candles.length >= MIN_CANDLES
        ? [[mint, held.candles] as const]
        : [];
    }),
  );
}

/** Research for the most traded stock that has a daily price history. */
export async function getLandingResearch(
  rows: readonly MarketRow[],
): Promise<LandingResearch | null> {
  // A pre-IPO company has no listed share. At most two tries: this is one panel.
  for (const row of rows.filter((r) => r.kind !== "pre-ipo").slice(0, 2)) {
    const research = await getResearch(row);
    if (research.state !== "ok" || research.data.closes.length < 30) continue;
    const { closes, technicals, asOf } = research.data;
    return {
      symbol: row.symbol,
      underlyingSymbol: row.underlyingSymbol,
      closes: closes.slice(-RESEARCH_CLOSES),
      asOf,
      rsi14: technicals?.rsi14 ?? null,
      low52w: technicals?.low52w ?? null,
      high52w: technicals?.high52w ?? null,
    };
  }
  return null;
}
