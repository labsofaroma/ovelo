import { Suspense } from "react";
import type { LandingCharts, LandingMarket, LandingResearch } from "../live";
import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingSections } from "./LandingSections";
import { ChartsRefresh, LandingFeed } from "./live/HeroCards";
import "./landing-page.css";

/**
 * The landing page: hero with live token, basket and volume cards, the live market, how it works
 * and the tools. Every figure is observed (features/marketing/server.ts, then the live stream);
 * the copy streams first and never waits for one. The page draws its own header and footer, so
 * its route group has no SiteHeader or SiteFooter.
 */
export function Landing({
  market,
  charts,
  research,
}: {
  /** Null when market data is unavailable: the page then says so and shows no figures. */
  market: Promise<LandingMarket | null>;
  charts: Promise<LandingCharts>;
  research: Promise<LandingResearch | null>;
}) {
  return (
    <div className="lp lp-s1">
      <Suspense fallback={null}>
        <LandingFeed market={market} />
      </Suspense>
      <Suspense fallback={null}>
        <ChartsRefresh market={market} charts={charts} />
      </Suspense>
      <main id="main-content">
        <LandingHero market={market} charts={charts} />
        <LandingSections market={market} charts={charts} research={research} />
      </main>
      <LandingFooter />
    </div>
  );
}
