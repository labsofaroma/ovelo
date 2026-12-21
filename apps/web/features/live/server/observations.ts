import {
  jupiterPriceSchema,
  jupiterTokenSchema,
} from "@/lib/sdk/markets/schemas";
import { DECIMALS, type MarketRow } from "../../markets/schema";
import { fixedFromNumber, type Fixed } from "../../shared/fixed";
import type { LivePatch } from "../schema";

/**
 * What Jupiter last said about one mint. A field is present only when it was observed; a missing
 * one keeps the catalog snapshot's value, so nothing is ever blanked or invented here.
 */
export type Observation = {
  price?: {
    value: Fixed;
    at: string;
    source: "jupiter-tokens-v2" | "jupiter-price-v3";
    blockId: number | null;
  };
  /** Figures observed at `marketAt`. */
  marketAt?: string;
  change24h?: Fixed;
  volume24h?: Fixed;
  liquidity?: Fixed;
  marketCap?: Fixed;
  reference?: NonNullable<MarketRow["reference"]>;
};
export type Observations = Map<string, Observation>;

const usd = (value: number | null) =>
  (value === null ? null : fixedFromNumber(value, DECIMALS.usd)) ?? undefined;
const pct = (value: number | null) =>
  fixedFromNumber(value, DECIMALS.percent) ?? undefined;

/** A price from an older block than the one already held is a late answer, not news. */
function nextPrice(
  held: Observation["price"],
  usdPrice: number | null,
  blockId: number | null,
  source: NonNullable<Observation["price"]>["source"],
  at: string,
): Observation["price"] {
  const value = fixedFromNumber(usdPrice, DECIMALS.price);
  if (!value || BigInt(value.raw) <= 0n) return held;
  if (held?.blockId != null && blockId !== null && blockId < held.blockId)
    return held;
  return { value, at, source, blockId };
}

/** Jupiter Tokens V2 search: price, 24h change, volume, liquidity and market cap. */
export function applyTokens(
  into: Observations,
  payload: unknown,
  at: string,
): void {
  if (!Array.isArray(payload)) throw new Error("Jupiter token data malformed");
  for (const item of payload) {
    const token = jupiterTokenSchema.parse(item);
    if (!token.id) continue;
    const held = into.get(token.id) ?? {};
    const { buyVolume, sellVolume, priceChange } = token.stats24h;
    into.set(token.id, {
      ...held,
      price: nextPrice(
        held.price,
        token.usdPrice,
        token.priceBlockId,
        "jupiter-tokens-v2",
        at,
      ),
      marketAt: at,
      change24h: pct(priceChange) ?? held.change24h,
      volume24h:
        (buyVolume !== null && sellVolume !== null
          ? usd(buyVolume + sellVolume)
          : undefined) ?? held.volume24h,
      liquidity: usd(token.liquidity) ?? held.liquidity,
      marketCap: usd(token.mcap) ?? held.marketCap,
    });
  }
}

/** Jupiter Price V3: price, 24h change, liquidity and the xStocks underlying-share reference. */
export function applyPrices(
  into: Observations,
  payload: unknown,
  at: string,
): void {
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    throw new Error("Jupiter price data malformed");
  for (const [mint, item] of Object.entries(payload)) {
    const entry = jupiterPriceSchema.parse(item);
    const held = into.get(mint) ?? {};
    const share =
      entry.stockData.id === "xstocks"
        ? fixedFromNumber(entry.stockData.price, DECIMALS.price)
        : null;
    into.set(mint, {
      ...held,
      price: nextPrice(
        held.price,
        entry.usdPrice,
        entry.blockId,
        "jupiter-price-v3",
        at,
      ),
      marketAt: at,
      change24h: pct(entry.priceChange24h) ?? held.change24h,
      liquidity: usd(entry.liquidity) ?? held.liquidity,
      reference: share
        ? {
            price: share,
            observedAt: entry.stockData.updatedAt,
            source: "jupiter-stock-data",
          }
        : held.reference,
    });
  }
}

const newer = (at: string | undefined, than: string | null): boolean =>
  at !== undefined && (than === null || Date.parse(at) >= Date.parse(than));

/** The snapshot row with every newer observation laid over it. */
export function mergeRow(
  row: MarketRow,
  seen: Observation | undefined,
): MarketRow {
  if (!seen) return row;
  const merged = { ...row };
  if (seen.price && newer(seen.price.at, row.priceObservedAt)) {
    merged.price = seen.price.value;
    merged.priceObservedAt = seen.price.at;
    merged.priceSource = seen.price.source;
  }
  if (newer(seen.marketAt, row.priceObservedAt)) {
    merged.change24h = seen.change24h ?? row.change24h;
    merged.volume24h = seen.volume24h ?? row.volume24h;
    merged.liquidity = seen.liquidity ?? row.liquidity;
    merged.marketCap = seen.marketCap ?? row.marketCap;
  }
  // Same rule as the snapshot (lib/sdk/markets): xStocks only, and never over a Pyth quote.
  if (
    seen.reference &&
    row.issuer === "xstocks" &&
    row.reference?.source !== "pyth" &&
    newer(
      seen.reference.observedAt ?? undefined,
      row.reference?.observedAt ?? null,
    )
  )
    merged.reference = seen.reference;
  return merged;
}

export function toPatch(row: MarketRow): LivePatch {
  return {
    mint: row.mint,
    price: row.price,
    priceObservedAt: row.priceObservedAt,
    priceSource: row.priceSource,
    change24h: row.change24h,
    volume24h: row.volume24h,
    liquidity: row.liquidity,
    marketCap: row.marketCap,
    reference: row.reference,
  };
}
