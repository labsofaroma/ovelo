import { unselectableReason } from "../baskets/builder/assets";
import { filterRows, findRow } from "../markets/filter";
import { parseMarketFilters, type MarketRow } from "../markets/schema";
import { routes } from "../shared/routes";
import { RESULT_LIMIT, type SearchHit, type SearchResponse } from "./schema";

/** Lower is better; null does not match. */
function rank(row: MarketRow, needle: string): number | null {
  const symbol = row.symbol.toLowerCase();
  const underlying = row.underlyingSymbol.toLowerCase();
  const name = row.name.toLowerCase();
  if (symbol === needle || underlying === needle) return 0;
  if (symbol.startsWith(needle) || underlying.startsWith(needle)) return 1;
  if (name.startsWith(needle)) return 2;
  if (name.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(needle)))
    return 3;
  if (symbol.includes(needle) || name.includes(needle)) return 4;
  return null;
}

function toHit(rows: readonly MarketRow[], row: MarketRow): SearchHit {
  const owner = findRow(rows, row.symbol);
  return {
    mint: row.mint,
    symbol: row.symbol,
    name: row.name,
    underlyingSymbol: row.underlyingSymbol,
    issuer: row.issuer,
    logoUrl: row.logoUrl,
    href: routes.stock(owner?.mint === row.mint ? row.symbol : row.mint),
    notice: unselectableReason(row),
  };
}

/**
 * Pure: the navbar search over every listing. A full mint address matches exactly; otherwise the
 * closest symbol or company first, buyable listings before others, then the most traded.
 */
export function searchRows(
  rows: readonly MarketRow[],
  query: string,
  limit = RESULT_LIMIT,
): SearchResponse {
  // The first page only (PAGE_SIZE rows): enough to put the most traded listings first.
  const byVolume = filterRows(rows, parseMarketFilters({})).rows;
  if (!query) {
    const popular = byVolume
      .filter((row) => row.volume24h && !unselectableReason(row))
      .slice(0, limit);
    return {
      kind: "popular",
      total: popular.length,
      hits: popular.map((row) => toHit(rows, row)),
    };
  }
  const exact = rows.find((row) => row.mint === query);
  if (exact) return { kind: "matches", total: 1, hits: [toHit(rows, exact)] };

  const needle = query.toLowerCase();
  const volumeOrder = new Map(byVolume.map((row, i) => [row.mint, i]));
  const position = (row: MarketRow) => volumeOrder.get(row.mint) ?? Infinity;
  const matches = rows
    .flatMap((row) => {
      const score = rank(row, needle);
      return score === null
        ? []
        : [{ row, score, blocked: Number(unselectableReason(row) !== null) }];
    })
    .sort(
      (a, b) =>
        a.score - b.score ||
        a.blocked - b.blocked ||
        // Rows past the first page compare equal (Infinity - Infinity is NaN).
        (position(a.row) === position(b.row)
          ? 0
          : position(a.row) - position(b.row)) ||
        a.row.symbol.localeCompare(b.row.symbol),
    );
  return {
    kind: "matches",
    total: matches.length,
    hits: matches.slice(0, limit).map(({ row }) => toHit(rows, row)),
  };
}
