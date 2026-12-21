/**
 * Third-party live charts of the token itself (its Solana pools). The providers draw and own the
 * data; the page only frames them and says so. Their hosts are in the CSP's frame-src (server/csp.ts).
 */
export const CHART_PROVIDERS = [
  {
    id: "dexscreener",
    label: "DexScreener",
    embedUrl: (mint: string) =>
      `https://dexscreener.com/solana/${encodeURIComponent(mint)}?embed=1&theme=dark&trades=0&info=0`,
    pageUrl: (mint: string) =>
      `https://dexscreener.com/solana/${encodeURIComponent(mint)}`,
  },
  {
    id: "gmgn",
    label: "GMGN",
    embedUrl: (mint: string) =>
      `https://www.gmgn.cc/kline/sol/${encodeURIComponent(mint)}?theme=dark&interval=15`,
    pageUrl: (mint: string) =>
      `https://gmgn.ai/sol/token/${encodeURIComponent(mint)}`,
  },
] as const;

export type ChartProvider = (typeof CHART_PROVIDERS)[number];
export type ChartProviderId = ChartProvider["id"];
