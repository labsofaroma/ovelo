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

/** Jupiter's public chart API (no key): 15-minute USD closes of the token itself. */
const JUPITER_CHARTS = "https://datapi.jup.ag/v2/charts";
const TIMEOUT_MS = 8_000;
/** A held chart is asked for again after this long; live prices continue it meanwhile. */
export const CHART_REFRESH_MS = 10 * 60_000;
const DAY_MS = 86_400_000;
const CANDLE_MINUTES = 15;
const CANDLES = DAY_MS / (CANDLE_MINUTES * 60_000);
/** Fewer trades than this in a day do not make a chart. */
export const MIN_CANDLES = 8;
const RESEARCH_CLOSES = 252;

const chartsSchema = z.object({
  candles: z.array(
    z.object({
      time: z.number(),
      close: z.number(),
    }),
  ),
});

/** The last 24h of 15-minute closes, oldest first. Intervals without a trade stay absent. */
export async function fetchCandles(
  mint: string,
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<Candle[]> {
  const response = await fetcher(
    `${JUPITER_CHARTS}/${mint}?interval=15_MINUTE&to=${now}&candles=${CANDLES}&type=price&quote=usd`,
    {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(`Jupiter charts HTTP ${response.status}`);
  const { candles } = chartsSchema.parse(await response.json());
  return candles
    .flatMap((bar) => {
      // Jupiter stamps the start of the interval, in seconds. The running bar is as of now.
      const t = Math.min(bar.time * 1_000 + CANDLE_MINUTES * 60_000, now);
      const c = fixedFromNumber(bar.close, DECIMALS.price);
      return c && BigInt(c.raw) > 0n && t >= now - DAY_MS ? [{ t, c }] : [];
    })
    .sort((a, b) => a.t - b.t);
}

/**
 * Charts live in this process and are refreshed by one queue, whoever is watching. Visitors
 * must never decide how many provider requests are sent.
 */
/** After a refusal or an outage nothing is sent for this long; after a few in a row, the run ends. */
export const COOL_DOWN_MS = 30_000;
const MAX_FAILURES = 3;
/** How long one page waits for charts that are still on their way. */
const WAIT_MS = 6_500;
/** A chart older than this is dropped, not shown as the last 24 hours. */
const MAX_AGE_MS = 60 * 60_000;

type Held = { candles: Candle[]; at: number };
type ChartStore = {
  held: Map<string, Held>;
  /** Mints waiting for a chart, in the order they were asked for. */
  queue: Set<string>;
  running: Promise<void> | null;
};
const emptyStore = (): ChartStore => ({
  held: new Map(),
  queue: new Set(),
  running: null,
});
let store = emptyStore();
export function resetLandingForTests(): void {
  store = emptyStore();
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms).unref?.();
  });
}

/** One request per queued mint. A mint that answers is kept; a round fails only when none do. */
async function refresh(from: ChartStore): Promise<void> {
  const mints = [...from.queue];
  const results = await Promise.allSettled(
    mints.map(async (mint) => [mint, await fetchCandles(mint)] as const),
  );
  let failed: unknown;
  for (const [i, result] of results.entries()) {
    const mint = mints[i]!;
    if (result.status === "fulfilled") {
      from.held.set(mint, { candles: result.value[1], at: Date.now() });
      from.queue.delete(mint);
    } else failed ??= result.reason;
  }
  if (failed && from.queue.size === mints.length) throw failed;
}

async function drain(from: ChartStore): Promise<void> {
  let failures = 0;
  while (from.queue.size)
    try {
      await refresh(from);
      failures = 0;
    } catch (error) {
      failures += 1;
      if (failures === 1)
        logger.warn({ err: error }, "landing charts refresh failed");
      if (failures >= MAX_FAILURES) from.queue.clear();
      else await pause(COOL_DOWN_MS);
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
    await Promise.race([from.running, pause(150)]);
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
