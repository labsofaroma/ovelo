/**
 * Logos of the third-party services Ovelo names (issuers, data providers, wallets, networks and
 * channels). Local files only; provenance: public/images/integrations/sources.json and
 * public/token-logos/manifest.json. They identify a source, they do not claim a partnership.
 */
const local = (file: string) => `/images/integrations/${file}`;

export const BRANDS = {
  solana: { name: "Solana", src: local("solana.webp") },
  solscan: { name: "Solscan", src: local("solscan.webp") },
  jupiter: { name: "Jupiter", src: local("jupiter.png") },
  pyth: { name: "Pyth", src: local("pyth.png") },
  xstocks: { name: "xStocks", src: local("xstocks.webp") },
  prestocks: { name: "PreStocks", src: local("prestocks.webp") },
  backpack: { name: "Backpack", src: local("backpack.webp") },
  phantom: { name: "Phantom", src: local("phantom.webp") },
  solflare: { name: "Solflare", src: local("solflare.webp") },
  walletconnect: { name: "WalletConnect", src: local("walletconnect.webp") },
  dexscreener: { name: "DexScreener", src: local("dexscreener.webp") },
  gmgn: { name: "GMGN", src: local("gmgn.webp") },
  yahoo: { name: "Yahoo Finance", src: local("yahoo-finance.webp") },
  pumpfun: { name: "Pump.fun", src: local("pumpfun.webp") },
  x: { name: "X", src: local("x.webp") },
  telegram: { name: "Telegram", src: local("telegram.webp") },
  discord: { name: "Discord", src: local("discord.webp") },
  linkedin: { name: "LinkedIn", src: local("linkedin.webp") },
  github: { name: "GitHub", src: local("github.webp") },
  usdc: { name: "USDC", src: "/token-logos/usdc.png" },
  usdt: { name: "USDT", src: "/token-logos/usdt.svg" },
  sol: { name: "SOL", src: "/token-logos/sol.png" },
} as const;

export type BrandId = keyof typeof BRANDS;

const IDS = Object.keys(BRANDS) as BrandId[];
const PATTERNS = IDS.map(
  (id) =>
    [
      id,
      new RegExp(`(?<![\\w$])${BRANDS[id].name.replace(".", "\\.")}(?!\\w)`),
    ] as const,
);

/** Every known service named in a label, in reading order: "Jupiter Tokens V2" gives Jupiter. */
export function brandsIn(text: string | null | undefined): BrandId[] {
  if (!text) return [];
  return PATTERNS.map(([id, pattern]) => ({ id, at: text.search(pattern) }))
    .filter((hit) => hit.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((hit) => hit.id);
}
