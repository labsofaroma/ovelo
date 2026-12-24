import { Suspense } from "react";
import { LandingHeader } from "./LandingHeader";
import {
  HeroCards,
  HeroChips,
  type ChartsPromise,
  type MarketPromise,
} from "./live/HeroCards";
import styles from "./live/live.module.css";
import { ProductHuntBadge } from "./ProductHuntBadge";
import { LandingLink as Link } from "./client";

/** The hero: glow, stars, headline, and live cards of the most traded tokens and a basket. */
export function LandingHero({
  market,
  charts,
}: {
  market: MarketPromise;
  charts: ChartsPromise;
}) {
  return (
    <section className="lp-hero lp-s2">
      <div className="lp-s3" aria-hidden="true"></div>
      <svg className="lp-s4" aria-hidden="true" width="100%" height={900}>
        <filter id="heroGrain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            stitchTiles="stitch"
          ></feTurbulence>
          <feColorMatrix type="saturate" values="0"></feColorMatrix>
        </filter>
        <rect width="100%" height="100%" filter="url(#heroGrain)"></rect>
      </svg>
      <div className="lp-s5" aria-hidden="true"></div>
      <div className="lp-s6" aria-hidden="true"></div>
      <div className="lp-s7" aria-hidden="true"></div>
      <div className="lp-s8" aria-hidden="true"></div>
      <div className="lp-hero-dot lp-s9" aria-hidden="true"></div>
      <div className="lp-main-horizon lp-s10" aria-hidden="true"></div>
      <LandingHeader />
      <Suspense fallback={null}>
        <HeroChips market={market} />
      </Suspense>
      <h1 className="lp-hero-title lp-s42">
        Invest in stock
        <br />
        baskets on Solana
      </h1>
      <p className="lp-hero-sub lp-s43">
        Research tokenized equities, build a basket and sign every purchase with
        your own wallet.
      </p>
      <div className="lp-hero-cta lp-s44">
        <Link className="lp-cta lp-s45" href="/markets">
          Explore markets
          <svg
            width={18}
            height={12}
            viewBox="0 0 18 12"
            fill="none"
            stroke="#f4f4f6"
            strokeWidth="1.3"
            aria-hidden="true"
          >
            <path d="M0 6h17M12 1l5 5-5 5"></path>
          </svg>
        </Link>
      </div>
      <ProductHuntBadge />
      {/* Invest hidden: recurring is off the frontend until mainnet recurring ships (see _invest).
          A side card used to read: Recurring plan · Devnet test-token demo · Weekly. */}
      <Suspense
        fallback={
          <div
            className={`lp-main-card lp-s56 ${styles.heroCard}`}
            aria-hidden="true"
          />
        }
      >
        <HeroCards market={market} charts={charts} />
      </Suspense>
    </section>
  );
}
