import { isPositive, type Fixed } from "../shared/fixed";
import { filterRows } from "./filter";
import { marketFiltersSchema, type MarketRow } from "./schema";

export const TICKER_SIZE = 20;

export type TickerRow = MarketRow & { marketCap: Fixed; change24h: Fixed };

/**
 * The most traded listings for the price line under the top bar. A listing without an observed
 * price, market cap or 24h change is left out, never shown with a stand-in figure.
 */
export function tickerRows(rows: readonly MarketRow[]): TickerRow[] {
  const complete = rows.filter(
    (row): row is TickerRow =>
      !row.tradingHalted &&
      isPositive(row.price) &&
      isPositive(row.marketCap) &&
      row.change24h !== null,
  );
  // The default filters sort by 24h volume; one page holds more than TICKER_SIZE.
  return filterRows(complete, marketFiltersSchema.parse({})).rows.slice(
    0,
    TICKER_SIZE,
  ) as TickerRow[];
}
