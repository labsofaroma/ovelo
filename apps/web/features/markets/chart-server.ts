import "server-only";
import { z } from "zod";
import { logger } from "@/server/logger";
import { DECIMALS } from "./schema";
import { fixedFromNumber } from "../shared/fixed";
import { upstreamOutageSimulated } from "../shared/upstream";
import {
  CHART_RANGES,
  type ChartRangeId,
  type TokenCandle,
} from "./chart-ranges";

/** Jupiter's public chart API (no key): USD closes of the token itself. */
const JUPITER_CHARTS = "https://datapi.jup.ag/v2/charts";
const TIMEOUT_MS = 8_000;
/** A held chart is asked for again after this long. */
export const CHART_REFRESH_MS = 10 * 60_000;
/** A chart older than this is dropped, not shown as the current window. */
const MAX_AGE_MS = 60 * 60_000;

const chartsSchema = z.object({
  candles: z.array(
    z.object({
      time: z.number(),
      close: z.number(),
    }),
  ),
});

type Held = { candles: TokenCandle[]; at: number };
type Store = {
  held: Map<string, Held>;
  inflight: Map<string, Promise<TokenCandle[]>>;
};

const emptyStore = (): Store => ({ held: new Map(), inflight: new Map() });
let store = emptyStore();
export function resetTokenChartsForTests(): void {
  store = emptyStore();
}

const keyOf = (mint: string, range: ChartRangeId) => `${mint}:${range}`;

/** Observed closes for one range, oldest first. Intervals without a trade stay absent. */
export async function fetchTokenCloses(
  mint: string,
  range: ChartRangeId,
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<TokenCandle[]> {
  const spec = CHART_RANGES[range];
  const response = await fetcher(
    `${JUPITER_CHARTS}/${mint}?interval=${spec.interval}&to=${now}&candles=${spec.candles}&type=price&quote=usd`,
    {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(`Jupiter charts HTTP ${response.status}`);
  const { candles } = chartsSchema.parse(await response.json());
  const oldest = now - spec.windowMs;
  return candles
    .flatMap((bar) => {
      // Jupiter stamps the start of the interval, in seconds. The running bar is as of now.
      const t = Math.min(bar.time * 1_000 + spec.minutes * 60_000, now);
      const c = fixedFromNumber(bar.close, DECIMALS.price);
      return c && BigInt(c.raw) > 0n && t >= oldest ? [{ t, c }] : [];
    })
    .sort((a, b) => a.t - b.t);
}

async function load(mint: string, range: ChartRangeId): Promise<TokenCandle[]> {
  const key = keyOf(mint, range);
  const pending = store.inflight.get(key);
  if (pending) return pending;
  const request = fetchTokenCloses(mint, range)
    .then((candles) => {
      store.held.set(key, { candles, at: Date.now() });
      return candles;
    })
    .finally(() => {
      store.inflight.delete(key);
    });
  store.inflight.set(key, request);
  return request;
}

/**
 * Closes for a listed token. A fresh hold is reused. A failed refresh keeps a chart younger
 * than an hour; otherwise the caller sees the failure.
 */
export async function getTokenChart(
  mint: string,
  range: ChartRangeId,
): Promise<TokenCandle[]> {
  if (upstreamOutageSimulated()) return [];
  const held = store.held.get(keyOf(mint, range));
  if (held && Date.now() - held.at < CHART_REFRESH_MS) return held.candles;
  try {
    return await load(mint, range);
  } catch (error) {
    logger.warn({ err: error, mint, range }, "token chart refresh failed");
    if (held && Date.now() - held.at < MAX_AGE_MS) return held.candles;
    throw error;
  }
}
