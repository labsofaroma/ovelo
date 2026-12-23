import type { MarketRow, MarketsView } from "../markets/schema";
import {
  toLandingMarket,
  type LandingCharts,
  type LandingMarket,
} from "./live";

export const NVDA = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
export const AAPL = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
const AT = "2026-12-21T12:00:00.000Z";

export const marketRow = (over: Partial<MarketRow> = {}): MarketRow => ({
  mint: NVDA,
  symbol: "NVDAx",
  name: "NVIDIA xStock",
  underlyingSymbol: "NVDA",
  issuer: "xstocks",
  kind: "equity",
  logoUrl: null,
  verified: true,
  tradingHalted: false,
  tradingNotice: null,
  sourceUrl: "https://xstocks.fi",
  price: { raw: "141000000", decimals: 6 },
  priceObservedAt: AT,
  priceSource: "jupiter-tokens-v2",
  change24h: { raw: "10000", decimals: 4 },
  volume24h: { raw: "900000000", decimals: 2 },
  liquidity: { raw: "200000000", decimals: 2 },
  marketCap: { raw: "10000000000", decimals: 2 },
  reference: {
    price: { raw: "140000000", decimals: 6 },
    observedAt: AT,
    source: "pyth",
  },
  ...over,
});

export function marketsView(): MarketsView {
  const apple = marketRow({
    mint: AAPL,
    symbol: "AAPLx",
    name: "Apple xStock",
    underlyingSymbol: "AAPL",
    price: { raw: "341000000", decimals: 6 },
    change24h: { raw: "-20000", decimals: 4 },
    volume24h: { raw: "100000000", decimals: 2 },
    reference: null,
  });
  const mover = (row: MarketRow) => ({
    symbol: row.symbol,
    name: row.name,
    change24h: row.change24h,
    volume24h: row.volume24h,
  });
  const basket = {
    id: "two-tech",
    name: "Two Tech",
    ticker: "TWO",
    description: "",
    category: null,
    available: true,
    missingSymbols: [],
    unpricedSymbols: [],
    members: [
      { mint: NVDA, symbol: "NVDAx", weightBps: 7_500 },
      { mint: AAPL, symbol: "AAPLx", weightBps: 2_500 },
    ],
  };
  return {
    asOf: AT,
    status: "live",
    sources: [],
    warnings: [],
    rows: [apple, marketRow()],
    baskets: [{ ...basket, id: "gone", missingSymbols: ["TSLAx"] }, basket],
    pulse: {
      totalAssets: 2,
      tradableAssets: 2,
      pricedAssets: 2,
      advancing: 1,
      declining: 1,
      unchanged: 0,
      coveredAssets: 2,
      volume24h: { raw: "1000000000", decimals: 2 },
      volumeCoveredAssets: 2,
      topVolume: [mover(marketRow()), mover(apple)],
      gainers: [mover(marketRow())],
      losers: [mover(apple)],
    },
  };
}

export const landingMarket = (): LandingMarket =>
  toLandingMarket(marketsView());

/** Twelve 15-minute closes ending at the fixture prices, so a landing chart can be drawn. */
export const landingCharts = (): LandingCharts => {
  const at = Date.parse(AT);
  const series = (last: number) =>
    Array.from({ length: 12 }, (_, i) => ({
      t: at - (11 - i) * 900_000,
      c: { raw: String((last - 11 + i) * 1_000_000), decimals: 6 },
    }));
  return {
    [NVDA]: series(141),
    [AAPL]: series(341),
  };
};
