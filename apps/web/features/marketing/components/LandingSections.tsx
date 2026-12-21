import { BrandLogo } from "../../shared/components/BrandLogo";

/** "Built with", "Research, build and automate" and the tools grid. Copy and product facts only. */
export function LandingSections() {
  return (
    <>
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
            <div className="lp-s83" aria-hidden="true">
              <div className="lp-s84"></div>
              <div className="lp-s85">
                <span className="lp-s86">Overview</span>
                <span className="lp-s87">Technicals</span>
                <span className="lp-s87">Fundamentals</span>
              </div>
              <div className="lp-s88"></div>
              <div className="lp-s89"></div>
              <div className="lp-s90"></div>
              <div className="lp-s91">
                <div className="lp-s92">News</div>
                <div className="lp-s93">Where available</div>
              </div>
              <div className="lp-s94">
                <div className="lp-s92">Data status</div>
                <div className="lp-s93">Stale stays visible</div>
              </div>
            </div>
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
                <span className="lp-s100">Paper fills</span>
                <span className="lp-s101">Simulated</span>
                <span className="lp-s102">virtual, no holdings</span>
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
            <div className="lp-s106" aria-hidden="true">
              <div className="lp-s107"></div>
              <span className="lp-s108">Sample allocation</span>
              <div className="lp-s109"></div>
              <div className="lp-s110"></div>
              <div className="lp-s111"></div>
              <div className="lp-s112"></div>
              <div className="lp-s113"></div>
              <span className="lp-s114">NVIDIA (NVDAx)</span>
              <span className="lp-s115">Apple (AAPLx)</span>
              <span className="lp-s116">Microsoft (MSFTx)</span>
              <span className="lp-s117">Tesla (TSLAx)</span>
              <span className="lp-s118">40%</span>
              <span className="lp-s119">30%</span>
              <span className="lp-s120">20%</span>
              <span className="lp-s121">10%</span>
              <div className="lp-s122">
                <div className="lp-s123"></div>
              </div>
              <div className="lp-s124">
                <div className="lp-s125"></div>
              </div>
              <div className="lp-s126">
                <div className="lp-s127"></div>
              </div>
              <div className="lp-s128">
                <div className="lp-s129"></div>
              </div>
            </div>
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
          Browse, build and practice first. Check every debit, minimum output
          and fee when you are ready.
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
            <h3 className="lp-s137">Paper practice</h3>
            <p className="lp-s138">
              Practise with simulated paper fills on any stock&rsquo;s buy
              ticket. Paper fills are not a forecast of real execution.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
