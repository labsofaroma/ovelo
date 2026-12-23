import { z } from "zod";
import {
  basketSummarySchema,
  marketRowSchema,
  pulseSchema,
  type BasketSummary,
  type MarketRow,
  type MarketsView,
} from "../markets/schema";
import { fixedSchema, isPositive, toBigInt, type Fixed } from "../shared/fixed";
import type { ClosePoint } from "../stock/schema";

/** What the landing page shows of the market. Client-safe: types and pure helpers only. */

export const BOARD_SIZE = 8;
export const HERO_SIZE = 5;
const BASKETS = 4;
/** The floating chips of the hero, by the symbol the issuer lists them under. */
export const CHIP_SYMBOLS = ["NVDAx", "AAPLx", "MSFTx", "TSLAx"] as const;

export const landingMarketSchema = z.object({
  asOf: z.string(),
  pulse: pulseSchema,
  /** Mints of the most traded listings, most traded first. */
  board: z.array(z.string()),
  baskets: z.array(basketSummarySchema),
  /** Every row the page shows. */
  rows: z.array(marketRowSchema),
});
export type LandingMarket = z.infer<typeof landingMarketSchema>;

/** One observed 15-minute USD close of the token, from Jupiter. */
export const candleSchema = z.object({ t: z.number().int(), c: fixedSchema });
export type Candle = z.infer<typeof candleSchema>;
/** Observed 24h closes by mint. A token without enough of them is absent. */
export type LandingCharts = Record<string, Candle[]>;

/** Share research for one listing: the underlying share's daily closes and technicals. */
export type LandingResearch = {
  symbol: string;
  underlyingSymbol: string;
  closes: ClosePoint[];
  asOf: string;
  rsi14: Fixed | null;
  low52w: Fixed | null;
  high52w: Fixed | null;
};

const shown = (row: MarketRow): boolean =>
  !row.tradingHalted && isPositive(row.price) && row.change24h !== null;

/** The board: listings with a price and a 24h change, highest observed 24h volume first. */
export function mostTraded(rows: readonly MarketRow[]): MarketRow[] {
  return rows
    .filter((row) => shown(row) && isPositive(row.volume24h))
    .sort((a, b) => {
      const d = toBigInt(b.volume24h!) - toBigInt(a.volume24h!);
      return d > 0n ? 1 : d < 0n ? -1 : 0;
    })
    .slice(0, BOARD_SIZE);
}

/** Picks the rows the landing page needs from the catalog snapshot. */
export function toLandingMarket(view: MarketsView): LandingMarket {
  const byMint = new Map(view.rows.map((row) => [row.mint, row]));
  const bySymbol = new Map(view.rows.map((row) => [row.symbol, row]));
  const board = mostTraded(view.rows).map((row) => row.mint);
  const baskets = view.baskets
    .filter(
      (basket) =>
        basket.available &&
        !basket.missingSymbols.length &&
        basket.members.length > 1 &&
        basket.members.every((m) => {
          const row = byMint.get(m.mint);
          return row !== undefined && shown(row);
        }),
    )
    .slice(0, BASKETS);
  const mints = new Set([
    ...board,
    ...CHIP_SYMBOLS.flatMap((s) => bySymbol.get(s)?.mint ?? []),
    ...baskets.flatMap((b) => b.members.map((m) => m.mint)),
    ...[...view.pulse.gainers, ...view.pulse.losers].flatMap(
      (m) => bySymbol.get(m.symbol)?.mint ?? [],
    ),
  ]);
  return {
    asOf: view.asOf,
    pulse: view.pulse,
    board,
    baskets,
    rows: [...mints].flatMap((mint) => byMint.get(mint) ?? []),
  };
}

/**
 * The basket's 24h change: its members' observed token changes at the published weights. Null
 * unless every member has one, so a gap is never averaged away.
 */
export function basketChange(
  basket: BasketSummary,
  rows: ReadonlyMap<string, Pick<MarketRow, "change24h">>,
): Fixed | null {
  const legs = basket.members.map((member) => ({
    change: rows.get(member.mint)?.change24h ?? null,
    weight: BigInt(member.weightBps),
  }));
  const decimals = legs[0]?.change?.decimals;
  if (decimals === undefined) return null;
  const terms: bigint[] = [];
  for (const { change, weight } of legs) {
    if (change?.decimals !== decimals) return null;
    terms.push(toBigInt(change) * weight);
  }
  // Totals come from a helper, not from `let x = 0n`: Next's file tracer evaluates a division of
  // two such variables with their first values and fails the build with "Division by zero".
  const weights = total(legs.map((leg) => leg.weight));
  if (weights <= 0n) return null;
  return { raw: (total(terms) / weights).toString(), decimals };
}

const total = (values: readonly bigint[]): bigint =>
  values.reduce((sum, value) => sum + value, 0n);

/** Token price against the share reference in percent (4 decimals): "+0.4200" is a premium. */
export function shareGap(
  row: Pick<MarketRow, "price" | "reference">,
): Fixed | null {
  const share = row.reference?.price;
  if (!isPositive(row.price) || !share || !isPositive(share)) return null;
  if (share.decimals !== row.price.decimals) return null;
  const a = toBigInt(row.price);
  const b = toBigInt(share);
  return { raw: (((a - b) * 1_000_000n) / b).toString(), decimals: 4 };
}
