# Product: Ovelo

_Referenced by `.21st/DESIGN.md`._

## One line

Own real stocks on Solana from your own wallet: research them, buy single names or themed baskets, and later invest automatically every week (mainnet recurring comes with Ovelo Guard, M12; until then a devnet test). Public site: [https://ovelo.fun](https://ovelo.fun).

## Who it's for

1. **Crypto-native savers** who hold USDC and want equity exposure without a broker.
2. **Non-US retail investors** with poor access to US stocks.
3. **Creators and curators** who publish baskets their audience can buy in one click (Blinks).

## Surfaces

Final routes since the M9 cutover (the old `/v1/*`, `/landing`, `/app`, `/sip`, `/basket/builder` and `/orders` URLs redirect 308; the prototype APIs answer 410).

| Route                                                          | Purpose                                                                                                                                                                                                                                                                                         | Network                                   | Label shown                                                                                                                                                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                            | editorial landing page with live market figures: token prices, volume and movers (Jupiter stream), 24h token charts (TradingView Lightweight Charts of Jupiter 15-minute closes, labelled), token against share price, published basket weights and one share's daily closes drawn with TradingView; no sample figures | mainnet data                              | source and time beside the figures; "unavailable" when a source is down                                                                                                                            |
| `/markets`, `/stock/[symbol]`                                  | catalog, token chart (TradingView Lightweight Charts of Jupiter closes, labelled; the labelled share-price history when Jupiter returns no token closes; TradingView thumbnails in the listings table on wide screens), trade ticket, research, news                                                                 | mainnet data; mainnet buy                 | mainnet spot purchase (ticket)                                                                                                                                                                     |
| `/baskets`, `/basket/[id]`, `/basket/new`                      | curated and creator baskets, builder, and a TradingView drawing of the hypothetical basket index from observed share closes                                                                                                                                                                      | mainnet buy                               | mainnet spot purchase (ticket)                                                                                                                                                                     |
| `/invest`                                                      | recurring investing                                                                                                                                                                                                                                                                             | **devnet only**                           | "Devnet test plans: test tokens, no real value", under a "Mainnet recurring: coming" notice that gives the reason and no date (M10, Path B)                                                        |
| `/portfolio` (activity at `/portfolio#activity`), `/watchlist` | holdings, orders, profit and loss, CSV export, saved assets                                                                                                                                                                                                                                     | mainnet                                   | mainnet holdings; P&L "average cost of what this wallet bought through Ovelo; 1 USDC counted as 1 USD"; "cost basis unknown" with the reason for anything else; paper practice kept in the browser |
| `/get-started`                                                 | onboarding: a wallet, SOL and USDC, a first buy                                                                                                                                                                                                                                                 | mainnet                                   | real balances; the suggested basket "is a starting point, not a recommendation"                                                                                                                    |
| `/creators`, `/creators/dashboard`                             | creator directory and publishing (invite-only); the signed-in creator's own dashboard                                                                                                                                                                                                           | mainnet                                   | buys, unique buyer count, volume and Blink share from confirmed receipts, with source and update time; "Fee share: off"; platform fee 1%, collection off                                          |
| `/settings`                                                    | theme, privacy choices, notifications, what each mode does, wallet terms status                                                                                                                                                                                                                 | —                                         | all three modes explained; notification channels off until turned on                                                                                                                               |
| `/privacy`, `/terms`, `/restricted`                            | legal pages and the restricted-location notice                                                                                                                                                                                                                                                  | —                                         | —                                                                                                                                                                                                  |
| `/ambassadors`                                                 | ambassador program, live on Discord: content posting on X is the main rule; tracks, published resources, the $10,000 pool for every 2 months, and the Discord path to apply                                                                                                                     | —                                         | no roster, referral rebate or fee share; the page has no application form and stores no answers                                                                                                    |
| `/team`                                                        | published team: Amaan Sayyad, CEO of Ovelo, and six contractors based in the USA, Europe, Nigeria, Turkey, and India                                                                                                                                                                            | —                                         | locations as published                                                                                                                                                                             |
| `/api/v1/*`, `/actions.json`                                   | versioned public API, Solana Actions and Blinks                                                                                                                                                                                                                                                 | mainnet (devnet for plans and the faucet) | —                                                                                                                                                                                                  |

## Product rules (must)

- Always label clearly whether something is a **mainnet spot purchase** or a **devnet recurring test**.
- Use only real, observed market data, with source and timestamp. Show stale or unavailable data as such.
- Funds never leave the user's wallet except in a transaction the user signed.
- Basket allocations shown must come from the SDK, not hard-coded figures.
- P&L comes only from Ovelo's own confirmed receipts and the exact fills of their transactions. Totals cover only holdings whose cost basis and price are both known, and say how many were left out.
- Notifications state facts from Ovelo's records (an amount, the cluster label, one link), and devnet messages say "[Devnet test]". Every channel is opt-in, wallet-signed and deletable.
- The published platform fee is 1%. Collection is off. Review shows that published rate with collection off. Quotes still encode 0 until collection is turned on.

## Never

- Invent prices, returns, testimonials or creator metrics.
- Estimate a cost basis, a fill or a P&L; show an example notification as a real one; list a basket's buyers.
- Present a suggested starting point as a recommendation, or link an on-ramp, exchange or affiliate the owner has not approved.
- Claim mainnet recurring investing or guaranteed bundle atomicity.
- Call a fixed 30-day cadence "monthly calendar scheduling".

## North-star metric

Weekly active wallets with at least one active recurring plan (after mainnet SIP launches). Until then: weekly wallets completing a basket buy.

## Next milestones

See [docs/ROADMAP.md](docs/ROADMAP.md).
