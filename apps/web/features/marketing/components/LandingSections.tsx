import { Suspense } from "react";
import { BrandLogo } from "../../shared/components/BrandLogo";
import type { LandingResearch } from "../live";
import { BasketPreview, ResearchPreview } from "./live/FeaturePreviews";
import type { ChartsPromise, MarketPromise } from "./live/HeroCards";
import { MarketBoard } from "./live/MarketBoard";
import { MarketTape } from "./live/MarketTape";
import styles from "./live/live.module.css";

/** The price line, "Built with", the live market, how it works and the tools grid. */
export function LandingSections({
  market,
  charts,
  research,
}: {
  market: MarketPromise;
  charts: ChartsPromise;
  research: Promise<LandingResearch | null>;
}) {
  const waiting = <div className={styles.preview} aria-hidden="true" />;
  return (
    <>
      <Suspense fallback={<div className={styles.tape} aria-hidden="true" />}>
        <MarketTape market={market} />
      </Suspense>
      <section className="lp-s74">
        <p className="lp-s75">Built with</p>
        <ul className="lp-logo-row lp-fade-up lp-s76" aria-label="Built with">
          <li className="lp-s77">
            <BrandLogo brand="solana" size={28} />
            Solana
          </li>
          <li className="lp-s77">
            <BrandLogo brand="jupiter" size={28} />
            Jupiter
          </li>
          <li className="lp-s77">
            <BrandLogo brand="xstocks" size={28} />
            xStocks
          </li>
          <li className="lp-s77">
            <BrandLogo brand="pyth" size={28} />
            Pyth
          </li>
        </ul>
      </section>
      <section className="lp-s78" id="live-market">
        <h2 className="lp-section-title lp-fade-up lp-s80">
          The market,
          <br />
          as it trades
        </h2>
        <p className="lp-s81">
          Tokenized stocks trade on Solana day and night. Every figure here
          comes from the market and moves when it does.
        </p>
        <Suspense
          fallback={<div className={styles.boardWait} aria-hidden="true" />}
        >
          <MarketBoard market={market} charts={charts} />
        </Suspense>
      </section>
      <section className="lp-s78" id="how-it-works">
        <span className="lp-s79">
          <svg width={13} height={13} viewBox="0 0 13 13" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M6.5 0 L12.5 3.4 V9.6 L6.5 13 L.5 9.6 V3.4 Z M6.5 4.3 a2.2 2.2 0 1 0 .01 0 Z"
              fill="#fff"
            ></path>
          </svg>
          How it works
        </span>
        <h2 className="lp-section-title lp-fade-up lp-s80">
          Research, build and automate
          <br />
          from one wallet-first interface
        </h2>
        <p className="lp-s81">
          Tokenized securities are issuer-defined exposure, not direct brokerage
          shares. Ovelo keeps issuer, route and custody details in front of you
          before you sign.
        </p>
        <div className="lp-feature-grid lp-s82">
          <article>
            <Suspense fallback={waiting}>
              <ResearchPreview research={research} />
            </Suspense>
            <h3 className="lp-s95">
              <svg
                width={23}
                height={23}
                viewBox="0 0 23 23"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M6 0h11a6 6 0 0 1 6 6v11a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Z M5 17v2h2v-2Z M9 13v6h2v-6Z M13 15v4h2v-4Z M17 9v10h2V9Z M4 11l5-4 3 2 5-5 1 1-6 6-3-2-4 3Z"
                  fill="#fff"
                ></path>
              </svg>
              Stock research
            </h3>
            <p className="lp-s96">
              Overview, technicals, fundamentals, news and events in one place,
              wherever upstream data exists.
            </p>
          </article>
          <article>
            <div className="lp-s97" aria-hidden="true">
              <div className="lp-s98">
                <span className="lp-s99"></span>
                <span className="lp-s100">Mainnet purchase</span>
                <span className="lp-s101">You sign</span>
                <span className="lp-s102">in your own wallet</span>
              </div>
              <div className="lp-s103">
                <span className="lp-s104"></span>
                <span className="lp-s100">Connected wallet</span>
                <span className="lp-s105">Tokens settle to you</span>
                <span className="lp-s102"></span>
              </div>
            </div>
            <h3 className="lp-s95">
              <svg
                width={20}
                height={23}
                viewBox="0 0 20 23"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 0l10 3.5v8c0 5.5-4 9.5-10 11.5C4 21 0 17 0 11.5v-8Z M5 11.5l4 4 7-7-1.6-1.6L9 12.3 6.6 10Z"
                  fill="#fff"
                ></path>
              </svg>
              Self-custody by design
            </h3>
            <p className="lp-s96">
              No custodial vault for mainnet purchases. You review and sign each
              transaction, and outputs settle to your wallet.
            </p>
          </article>
          <article>
            <Suspense fallback={waiting}>
              <BasketPreview market={market} />
            </Suspense>
            <h3 className="lp-s95">
              <svg
                width={18}
                height={23}
                viewBox="0 0 18 23"
                aria-hidden="true"
              >
                <path d="M11 0 L1 13 H8 L6 23 L17 9 H10 Z" fill="#fff"></path>
              </svg>
              Baskets
            </h3>
            <p className="lp-s96">
              Build a basket of 2 to 12 assets and review every leg before you
              sign in your own wallet.
            </p>
          </article>
        </div>
      </section>
      <section className="lp-s130">
        <span className="lp-s131">
          <svg width={11} height={13} viewBox="0 0 18 23" aria-hidden="true">
            <path d="M11 0 L1 13 H8 L6 23 L17 9 H10 Z" fill="#fff"></path>
          </svg>
          Tools
        </span>
        <h2 className="lp-section-title lp-fade-up lp-s132">
          Everything you need
          <br />
          before you sign
        </h2>
        <p className="lp-s133">
          Browse and build first. Check every debit, minimum output and fee when
          you are ready.
        </p>
        <div className="lp-tool-grid lp-s134">
          <article className="lp-tool-card lp-s135">
            <div className="lp-s136" aria-hidden="true"></div>
            <svg
              width={38}
              height={38}
              viewBox="0 0 38 38"
              fill="none"
              stroke="#f4f4f4"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <rect x="2" y="2" width={34} height={34} rx="9"></rect>
              <path d="M11 16v6M19 12v14M27 16v6"></path>
            </svg>
            <h3 className="lp-s137">Evidence-led market data</h3>
            <p className="lp-s138">
              Prices and breadth come from observed data. Unavailable and stale
              states are shown, never filled in.
            </p>
          </article>
          <article className="lp-tool-card lp-s139">
            <svg
              width={40}
              height={38}
              viewBox="0 0 40 38"
              fill="none"
              stroke="#f4f4f4"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <rect x="2" y="3" width={32} height={24} rx="6"></rect>
              <path d="M7 31c1 3 3 4 6 4h16c6 0 9-3 9-8V14c0-3-1-5-3-6"></path>
              <circle cx="18" cy="15" r="5"></circle>
              <path d="M9 11v8M27 11v8" strokeLinecap="round"></path>
            </svg>
            <h3 className="lp-s137">Wallet-based portfolio</h3>
            <p className="lp-s138">
              Mainnet values come from wallet balances and available prices.
              Cost basis is not inferred from balances.
            </p>
          </article>
          <article className="lp-tool-card lp-s139">
            <svg
              width={38}
              height={38}
              viewBox="0 0 38 38"
              fill="none"
              stroke="#f4f4f4"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M24 4H11a9 9 0 0 0-9 9v14a9 9 0 0 0 9 9h14a9 9 0 0 0 9-9V15"></path>
              <circle cx="31" cy="7" r="5"></circle>
              <path d="M10 19h9M10 27h16"></path>
            </svg>
            <h3 className="lp-s137">Review before you sign</h3>
            <p className="lp-s138">
              Every buy ticket shows the route, fees, price impact and minimum
              received before your wallet is asked to sign.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
