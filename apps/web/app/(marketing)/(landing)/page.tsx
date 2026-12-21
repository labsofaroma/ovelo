import type { Metadata } from "next";
import { Landing } from "@/features/marketing/components/Landing";
import {
  getLandingCharts,
  getLandingMarket,
  getLandingResearch,
} from "@/features/marketing/server";
import { v1Metadata } from "@/features/shared/metadata";
import { routes } from "@/features/shared/routes";

/**
 * M4: rendered per request (per-request CSP nonce). The market data streams in behind the copy,
 * from the same cached snapshot as every other page.
 */

export const metadata: Metadata = v1Metadata({
  title: "Own real stocks from your own wallet",
  description:
    "Research tokenized stocks and themed baskets on Solana with real, sourced market data. Every price shows its source and time.",
  path: routes.home,
});

export default function LandingPage() {
  // A panel whose data fails shows its unavailable state; it never fails the page.
  const market = getLandingMarket().catch(() => null);
  const board = market.then((m) =>
    m
      ? m.board.flatMap((mint) => m.rows.find((r) => r.mint === mint) ?? [])
      : [],
  );
  const charts = board
    .then((rows) => getLandingCharts(rows.map((row) => row.mint)))
    .catch(() => ({}));
  const research = board.then(getLandingResearch).catch(() => null);
  return <Landing market={market} charts={charts} research={research} />;
}
