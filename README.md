# Ovelo

Self-custody interface for tokenized stocks on Solana. Research a company, buy a single name or a themed basket, and sign every purchase in your own wallet. Spot buys can be paid in USDC, USDT, or SOL.

- Website: [https://ovelo.fun](https://ovelo.fun)
- Demo: [https://www.youtube.com/watch?v=38mGVvZKGE0](https://www.youtube.com/watch?v=38mGVvZKGE0)
- GitHub: [https://github.com/labsofaroma/ovelo](https://github.com/labsofaroma/ovelo)
- X: [https://x.com/ovelofun](https://x.com/ovelofun)
- Telegram: [https://t.me/ovelofun](https://t.me/ovelofun)
- Discord: [https://discord.gg/XsC6dzZ8EC](https://discord.gg/XsC6dzZ8EC)
- Litepaper: [apps/web/public/litepaper.pdf](apps/web/public/litepaper.pdf) · source with diagrams: [docs/litepaper.md](docs/litepaper.md)
- Pitch deck: [apps/web/public/pitch-deck.pdf](apps/web/public/pitch-deck.pdf) · source: [docs/pitch-deck/pitch-deck.html](docs/pitch-deck/pitch-deck.html)
- Token: `$OVELOSFUN` on [Pump.fun](https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump)
  - CA: `GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump`
  - Pair: `2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V`
- Brand kit: [apps/web/public/brand-kit.zip](apps/web/public/brand-kit.zip)

## Contents

| # | Section |
| --- | --- |
| 1 | [What this is and who it's for](#1-what-this-is-and-who-its-for) |
| 2 | [Story and inspiration](#2-story-and-inspiration) |
| 3 | [Problem](#3-problem) |
| 4 | [Solution](#4-solution) |
| 5 | [How it works](#5-how-it-works) |
| 6 | [Target users](#6-target-users) |
| 7 | [Features](#7-features) |
| 8 | [Addresses and revenue](#8-addresses-and-revenue) |
| 9 | [Sponsor and partner integrations](#9-sponsor-and-partner-integrations) |
| 10 | [Tech stack](#10-tech-stack) |
| 11 | [Architecture](#11-architecture) |
| 12 | [Competitors](#12-competitors) |
| 13 | [Go to market](#13-go-to-market) |
| 14 | [Business model](#14-business-model) |
| 15 | [Roadmap](#15-roadmap) |
| 16 | [Team](#16-team) |
| 17 | [Run locally](#17-run-locally) |
| 18 | [Verify / tests](#18-verify--tests) |
| 19 | [Repo layout](#19-repo-layout) |
| 20 | [Security notes](#20-security-notes) |
| 21 | [License](#21-license) |
| 22 | [Token flywheel](#22-token-flywheel) |
| 23 | [Token details](#23-token-details) |

## 1. What this is and who it's for

Ovelo is a web app for people who want equity exposure on Solana without handing funds or keys to a broker or a vault. It is for crypto-native savers who hold USDC, retail investors outside the US with poor access to US stocks, and creators who publish baskets their audience can buy in one click.

Ovelo is software, not a broker or adviser. Tokenized stocks are issued by third parties. They are not available in every jurisdiction.

| Mode | What the public site offers | Where the assets sit |
| --- | --- | --- |
| Mainnet spot purchase | Research, single-stock buys, and basket buys | The user's own Solana wallet |
| Recurring investing | Off the public frontend until Ovelo Guard is on mainnet | Designed so bought stocks land in the owner's token accounts |

Markets, research, baskets, and the legal pages can be read with no wallet connected. A buy still needs a connected wallet.

## 2. Story and inspiration

The published materials describe the product, not a personal founder story. Tokenized US stocks already exist on Solana, and Jupiter, Pyth, and standard wallets already provide the rails. What was missing is a consumer front door: research, baskets, a signed buy, and later recurring investing, while the stocks stay in the user's wallet.

A separate origin story from the team has not been published in this repository.

```mermaid
flowchart LR
  Issuers["Tokenized stocks on Solana"]
  Rails["Jupiter, Pyth, standard wallets"]
  Door["Ovelo: research, baskets, signed buys"]
  Wallet["Stocks stay in the user's wallet"]
  Issuers --> Door
  Rails --> Door
  Door --> Wallet
```

## 3. Problem

People holding dollars on-chain cannot easily own the companies they follow.

| Gap | What the user runs into |
| --- | --- |
| Access | Outside the US, US stocks are often limited by minimums, fees, slow onboarding, or no access |
| Custody | Most stock apps, and many crypto platforms, take custody of the user's assets |
| Tools | A wallet and a DEX can swap a token. They do not provide research, baskets, a known cost basis, or recurring plans |
| Automation | Automated investing products usually need a deposit in a vault the operator controls. Jupiter's on-chain Recurring API also rejects xStocks, because those mints are Token-2022 |

## 4. Solution

Ovelo is a self-custody stock app on Solana.

- Research listed tokenized stocks with sourced, timestamped data.
- Buy one name, or a themed basket, in one review.
- The server prepares and checks the transaction. The user's wallet signs it. The tokens land in that wallet.
- Ovelo never holds user keys or funds.

| Job | Who does it |
| --- | --- |
| Hold keys and funds | The user's wallet |
| Read prices, research, and balances | Ovelo, from the sources named on each figure |
| Build and simulate the unsigned transaction | Ovelo server |
| Sign the purchase | The user's wallet |
| Submit, confirm, and record the receipt | Ovelo server, using the signed bytes only |

## 5. How it works

1. The user picks a stock or a basket. Prices come from Jupiter. Research shows its source and time.
2. Ovelo builds a Jupiter route from the payment token into each stock token, with a minimum output, and simulates the transaction on mainnet.
3. The user reviews the route, fees, minimum received, and risk disclosure, then signs in a standard Solana wallet.
4. Ovelo submits the signed transaction, confirms it, and records a receipt. The stocks stay in the user's wallet.

A basket that needs several transactions is sent as one Jito bundle, or not at all. If `JITO_BLOCK_ENGINE_URL` is unset, Ovelo refuses a basket that needs more than one transaction.

Recurring investing is designed around Ovelo Guard, Ovelo's own Solana program: a bounded allowance, one installment per period, a Pyth price floor, and delivery to the owner's token accounts. The public site keeps recurring investing off the frontend until Guard is on mainnet. The program in this repository is the devnet build. `/invest` is not served.

### Connect a wallet

The top bar has one Connect wallet control. On mainnet, when `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` is a valid project ID, that control opens Reown AppKit. The listed choices include Phantom, Solflare, Backpack, a WalletConnect QR code, and Search Wallet. Connecting lets the page read the wallet and ask it to sign. Ovelo never receives the private key.

```mermaid
sequenceDiagram
  actor User
  participant App as Ovelo app
  participant Wallet as User wallet
  participant Chain as Solana mainnet
  User->>App: Connect wallet
  App-->>User: Reown connect window, when the project ID is set
  User->>Wallet: Approve the connection
  Wallet-->>App: Public address
  App->>Chain: Read balances and holdings
  Chain-->>App: Observed balances
  App-->>User: Connected address
```

After a wallet is connected, the control shows the short address. Disconnect is a separate action in that menu.

### Buy one stock

```mermaid
sequenceDiagram
  actor User
  participant Wallet as User wallet
  participant App as Ovelo app
  participant Gates as Trading gates
  participant Jupiter
  participant Chain as Solana mainnet
  User->>App: Enter an amount and ask for a quote
  App->>Gates: Trading switch, location, beta, terms, caps
  Gates-->>App: Allowed
  App->>Jupiter: Build a route with a minimum output
  Jupiter-->>App: Unsigned transaction and reviewed figures
  App->>Chain: Simulate the unsigned transaction
  App-->>User: Review route, fees, minimum, risks
  User->>Wallet: Sign
  Wallet-->>App: Signed transaction
  App->>Gates: Authorization matches the reviewed bytes
  App->>Chain: Submit once
  Chain-->>App: Confirmation
  App-->>User: Receipt. Stocks stay in the wallet
```

The quote authorization is bound to the exact transaction bytes, the wallet, and an expiry. Altered bytes are refused. A request id is claimed so the same signed transaction is not broadcast twice.

### Buy a basket

```mermaid
sequenceDiagram
  actor User
  participant App as Ovelo app
  participant Jupiter
  participant Jito
  participant Chain as Solana mainnet
  User->>App: Review the basket buy
  App->>Jupiter: One route per stock leg
  Jupiter-->>App: Unsigned transactions
  App->>Chain: Simulate every transaction
  App-->>User: Review each leg, fees, minimums, risks
  User->>App: Signed transactions
  alt One transaction
    App->>Chain: Submit once
  else Several transactions
    App->>Jito: One bundle, or refuse the order
    Jito->>Chain: Bundle
  end
  Chain-->>App: Confirmation
  App-->>User: Receipt
```

A multi-transaction basket is sent as one bundle, or not at all. A rejected or uncertain bundle is not retried as separate transactions. Confirmation comes from the chain signatures.

### Terms before the first quote

```mermaid
sequenceDiagram
  actor User
  participant Wallet as User wallet
  participant App as Ovelo app
  participant Store as Postgres
  User->>App: First quote on this wallet
  App-->>User: Terms step
  App-->>Wallet: Challenge naming the terms version and text hash
  User->>Wallet: Sign the message
  Wallet-->>App: Signature
  App->>Store: Record the acceptance
  App-->>User: Quote can continue
```

A later change to the terms version or the terms text requires the wallet to accept again. Trading is blocked in a restricted location, and a missing country fails closed.

### Receipt states

```mermaid
stateDiagram-v2
  [*] --> pending: signed transaction submitted
  pending --> confirmed: chain confirmation and receipt
  pending --> failed: proven not to have landed
  pending --> unknown: status cannot be decided
  confirmed --> [*]
  failed --> [*]
  unknown --> [*]
```

A receipt moves from pending to confirmed or failed, and never back. A transaction that provably never landed is failed. Anything undecidable stays unknown.

### Research and charts

```mermaid
flowchart TD
  Page["Stock page"]
  Token["Jupiter token closes"]
  Share["Underlying share history"]
  Research["Company research"]
  Page --> Token
  Token -->|at least two closes| Chart["Token chart, TradingView, labelled as the token"]
  Token -->|fewer than two closes| Share
  Share --> Fallback["Share history, labelled as the share"]
  Page --> Research
  Research --> Facts["Company facts with source and time"]
```

The token chart is drawn from Jupiter closes. If Jupiter returns fewer than two token closes, the page shows the underlying share history when that history was observed, and says it is the share price. If a source is down, the page says the figure is unavailable. It does not fill in a sample price.

### Portfolio and profit and loss

```mermaid
sequenceDiagram
  actor User
  participant App as Ovelo app
  participant Store as Receipts and fill cache
  participant Chain as Solana mainnet
  User->>App: Open portfolio
  App->>Chain: Read current balances
  App->>Store: Confirmed receipts and exact fills
  Store-->>App: Average cost in integer units
  App-->>User: Holdings, with cost basis unknown when the chain balance is larger than Ovelo bought
```

Totals cover only holdings whose cost basis and price are both known, and the page says how many were left out.

### Notifications

Both channels are opt-in, wallet-signed, and deletable. A notification states a fact from Ovelo's records. Email is off.

```mermaid
sequenceDiagram
  actor User
  participant Wallet as User wallet
  participant App as Ovelo app
  participant Worker as Delivery worker
  participant Channel as Web push or Telegram
  User->>App: Turn a channel on
  App-->>Wallet: Sign the opt-in challenge
  Wallet-->>App: Signature
  App->>App: Store the subscription
  App->>Worker: A confirmed fact enters the outbox
  Worker->>Channel: Deliver
  Channel-->>User: Amount, cluster label, and one link
```

### Blink buy

```mermaid
sequenceDiagram
  participant Blink as Blink client
  participant App as Ovelo API
  participant Wallet as User wallet
  participant Chain as Solana mainnet
  Blink->>App: Request a basket Action
  App-->>Blink: Unsigned transaction, or disabled metadata
  Blink->>Wallet: Ask the user to sign
  Wallet-->>Blink: Signed transaction
  Blink->>Chain: Submit
  Blink->>App: Confirm callback
  App->>Chain: Read the transaction back
  App-->>Blink: Receipt recorded after the read
```

Under the production rules, the Action POST stays off unless `OVELO_ACTIONS=on`.

## 6. Target users

| User | What they come to do |
| --- | --- |
| Crypto-native savers | Hold USDC and want equity exposure without a broker |
| Non-US retail investors | Reach US stock exposure where local access is poor |
| Creators and curators | Publish a basket and share it as a Solana Blink |

## 7. Features

| Surface | Route | What it shows |
| --- | --- | --- |
| Landing | `/` | Market figures with source and time |
| Markets | `/markets` | Tokenized-stock catalog |
| Stock | `/stock/[symbol]` | Token price, TradingView chart of Jupiter closes, share history when the token has fewer than two closes, research, news, and the buy ticket |
| Baskets | `/baskets`, `/basket/[id]`, `/basket/new` | Curated baskets, creator baskets, and the builder |
| Portfolio | `/portfolio` | Holdings, activity, profit and loss, CSV export |
| Watchlist | `/watchlist` | Saved assets, kept in this browser |
| Get started | `/get-started` | Wallet, SOL for token accounts, a payment in USDC, USDT, or SOL, then a first buy |
| Creators | `/creators`, `/creators/dashboard` | Directory, invite-only publishing, and the signed-in creator's own baskets |
| Settings | `/settings` | Privacy, notifications, and wallet terms status |
| Ambassadors | `/ambassadors` | Live on Discord; content posting on X is the main rule; the $10,000 pool every 2 months |
| Legal | `/privacy`, `/terms`, `/restricted` | Policies and the restricted-location notice |

| Payment token | Role |
| --- | --- |
| USDC | Payment token |
| USDT | Payment token |
| SOL | Payment token and network fees |

Other features:

- Mainnet spot purchase paid in USDC, USDT, or SOL, routed through Jupiter.
- Basket weights come from the catalog.
- Public API under `/api/v1`, plus Solana Actions and Blinks for basket buys.
- Trading gates: restricted locations, signed terms, per-trade and daily caps, and an emergency stop.

The ambassador program is live on Discord. Content posting on X is the main rule. The ambassador page has no application form and stores no answers. The ambassador program pool is $10,000 for every 2 months. No roster, referral rebate, or fee share is published.

## 8. Addresses and revenue

Published addresses:

| What | Value |
| --- | --- |
| Website | [https://ovelo.fun](https://ovelo.fun) |
| Source | [https://github.com/labsofaroma/ovelo](https://github.com/labsofaroma/ovelo) |
| `$OVELOSFUN` mint (CA) | `GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump` |
| `$OVELOSFUN` pair | `2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V` |
| Treasury or fee wallet | None published. |
| Ovelo Guard program ID | `FYrrfhrysaGUwCNyTggqyKmTWqpg3vph8gzmSWt7QtTU`. Fixed by the program keypair. Not deployed yet. |

Revenue today: the platform fee is `1%`. Ovelo is not collecting it now. Boot refuses a non-zero `OVELO_PLATFORM_FEE_BPS`, so trades still encode `0`. Creator fee share is off, and no payout exists. This repository does not publish revenue figures.

The pitch deck describes the intended model: a 1% purchase fee on spot and basket buys, a recurring fee inside Ovelo Guard, and a creator share of fees on baskets they bring in. Collection of those fees is off in the current build.

## 9. Sponsor and partner integrations

No paid sponsor or partner is published in this repository. The app integrates these services:

| Service | Role in the current build |
| --- | --- |
| Solana mainnet | Balances, simulation, submit, and confirmation |
| Standard Solana wallets | Connect and sign. The server never holds the key |
| Reown AppKit | Connect window when the public project ID is configured |
| Jupiter | Prices, token charts, and swap routes |
| Pyth | Underlying share references, and the Guard price floor on the recurring path |
| Backed xStocks, PreStocks, Backpack | Catalog listings |
| Yahoo Finance and Wikipedia | Company research |
| Jito | Basket bundles |
| Neon Postgres | Receipts, baskets, terms, caps, notifications |
| Upstash Redis and QStash | Rate limits, idempotency, keeper runs, notification delivery |
| Solana Foundation Subscriptions | Allowance used by Ovelo Guard |

Issuer marks identify the listing. They do not mean those issuers endorsed Ovelo. Company marks identify the underlying asset. They do not mean those companies issued the tokens.

## 10. Tech stack

| Layer | Choice |
| --- | --- |
| App | Next.js 15 App Router, React 19, TypeScript strict |
| UI | Tailwind CSS v4 and `@ovelo/ui` |
| Chain client | `@solana/kit`, with wallet signing in the browser |
| Program | Anchor, Ovelo Guard v1 in Rust |
| Guard client | Codama client in `@ovelo/guard` |
| Data | Postgres via Drizzle, Upstash Redis |
| Tests | Vitest, Playwright, LiteSVM |
| Runtime | Node `24.12.0`, pnpm `10.31.0` |

## 11. Architecture

The browser talks to the Next.js app. The app reads market and research data, builds unsigned transactions, and writes receipts. Only the user's wallet can move the user's funds.

```mermaid
flowchart TB
  User["User"]
  Wallet["User wallet"]
  App["Ovelo web app and API"]
  Jupiter["Jupiter"]
  Pyth["Pyth"]
  Chain["Solana mainnet"]
  Store["Postgres, Redis, Next data cache"]
  User --> Wallet
  User --> App
  App -->|unsigned transaction| Wallet
  Wallet -->|signed transaction| App
  App --> Jupiter
  App --> Pyth
  App --> Store
  App -->|submit signed bytes| Chain
  Jupiter --> Chain
```

Ovelo Guard and the keeper are separate. The keeper can execute a due installment. It cannot change a plan, and bought stocks go to the plan owner. Guard is not on mainnet.

```mermaid
flowchart LR
  subgraph public["Public site today"]
    Pages["Markets, stocks, baskets, portfolio"]
    API["/api/v1"]
  end
  subgraph later["In the repository, not on mainnet"]
    Guard["Ovelo Guard devnet build"]
    Keeper["Keeper"]
  end
  Pages --> API
  Keeper --> Guard
```

### Request path

```mermaid
flowchart TD
  Req["Incoming request"]
  MW["Middleware: origin lock, HTTPS, CSP, rate limits, trading gates"]
  Gone["Removed prototype APIs answer 410"]
  Route["API route: parse, then call a feature service"]
  Page["Server-rendered page"]
  Req --> MW
  MW --> Gone
  MW --> Route
  MW --> Page
```

Trading gates run in this order: emergency stop, location, then beta access while the private beta is on. The quote route checks the gates again, then terms and caps.

```mermaid
flowchart TD
  Start["Trading request"]
  Stop{"OVELO_TRADING off?"}
  Place{"Restricted or unknown location?"}
  Beta{"Private beta on, and wallet not invited?"}
  Terms{"Current terms signed by this wallet?"}
  Caps{"Within per-trade and daily caps?"}
  Quote["Quote can be built"]
  Refuse["Refuse the request"]
  Start --> Stop
  Stop -->|yes| Refuse
  Stop -->|no| Place
  Place -->|yes| Refuse
  Place -->|no| Beta
  Beta -->|yes| Refuse
  Beta -->|no| Terms
  Terms -->|no| Refuse
  Terms -->|yes| Caps
  Caps -->|no| Refuse
  Caps -->|yes| Quote
```

### Data stores

| Store | What it holds |
| --- | --- |
| Postgres | Creators, baskets, receipts, terms, beta access, trade caps, notifications, purchase channels, fee-share ledger |
| Redis | Rate limits, trade idempotency, challenge nonces, keeper leases, fill cache |
| Next data cache | Market snapshots and research. An outage is never cached |
| Browser | Theme, consent, watchlist, basket drafts. Session tokens stay in memory |

### API groups

| Group | Examples | Auth |
| --- | --- | --- |
| Reads | `/api/v1/prices`, `/api/v1/markets/search`, `/api/v1/charts`, `/api/v1/chain`, `/api/v1/health` | Public read, rate limited |
| Trade | `/api/v1/trade/quote`, `/api/v1/trade/submit` | Gates, then a bound authorization on submit |
| Actions | `/api/v1/actions/baskets/[id]` | Same trade gates. POST stays off in production unless Actions are enabled |
| Wallet session | `/api/v1/session`, terms, beta, notifications | Wallet signature or a short session |
| Operator | `/api/v1/revalidate`, `/api/v1/notifications/deliver` | Bearer secret |

Every state-changing route needs a signature, an HMAC token, or a bearer secret. Responses use `{ code, message }` on errors.

### Deployment

Two platforms are supported: Vercel, and a self-hosted VPS behind Cloudflare. Production boot refuses a missing platform answer. Self-host sets `OVELO_PLATFORM=selfhost` and `OVELO_DEPLOY_ENV`.

```mermaid
flowchart LR
  Visitor["Visitor"]
  Edge["Cloudflare or Vercel edge"]
  App["Ovelo app"]
  Outside["Neon, Upstash, RPC, Jupiter, Pyth, Jito"]
  Visitor --> Edge --> App --> Outside
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Ovelo Guard, specified path

This sequence is the specified mainnet path. It is not a live product today. The devnet build records the installment with test tokens. The mainnet build of `execute_installment` fails closed.

```mermaid
sequenceDiagram
  actor Owner
  participant Guard as Ovelo Guard
  participant Subs as Subscriptions
  participant Keeper
  participant Pyth
  participant Jupiter
  Owner->>Subs: Approve a bounded allowance
  Keeper->>Pyth: Post a fresh price
  Keeper->>Guard: Execute the due period
  Guard->>Subs: Pull one installment
  Guard->>Jupiter: Swap each leg
  Jupiter-->>Guard: Stock tokens
  Guard-->>Owner: Deliver to owner accounts
  Guard-->>Keeper: Accept if the price floor is met
```

| Protection | Rule |
| --- | --- |
| Oracle floor | A swap must meet the Pyth price minus the plan's slippage limit |
| One installment | Exactly one installment leaves the owner's account |
| Period order | The oldest due period runs first |
| Close | The owner can always close the plan |

The repository's runnable Guard path is the devnet build. `/invest` is not served on the public site.

## 12. Competitors

The pitch deck compares categories, not named products:

| | Self-custody | Research | Baskets | Recurring | Creators |
| --- | --- | --- | --- | --- | --- |
| Traditional brokers | No | Yes | Some | Yes | No |
| Exchange stock tokens | No | Limited | No | Some | No |
| Raw DEX swaps | Yes | No | No | No | No |
| Ovelo | Yes | Yes | Yes | Not on mainnet yet | Yes |

## 13. Go to market

- Public beta at [ovelo.fun](https://ovelo.fun), with the demo, X, Telegram, Discord, and GitHub linked above.
- Creators publish baskets and share them as Blinks.
- The ambassador program is live on Discord. Content posting on X is the main rule. Ambassadors apply on Discord. The site has no application form and stores no answers.
- The north-star metric until mainnet recurring ships is weekly wallets that complete a basket buy. After that, it is weekly active wallets with at least one active recurring plan.
- `$OVELOSFUN` is live on Solana through [pump.fun](https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump). See [Token details](#23-token-details).

## 14. Business model

| Item | Current build |
| --- | --- |
| Platform fee | `1%`. Collection is off. Production boot refuses a non-zero encoded fee |
| Creator fee share | Off. No payout exists |
| `$OVELOSFUN` | Live on [pump.fun](https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump) |
| Per-trade cap | `$50`, when `OVELO_MAX_TRADE_USDC_RAW` is unset outside production |
| Daily cap | `$200` per wallet per UTC day, when `OVELO_MAX_DAILY_USDC_RAW` is unset outside production |

In production, an unset or zero cap stops boot. The beta values are `50000000` and `200000000` raw USDC units.

Published plan, from the pitch deck, once collection is turned on:

- A 1% fee on spot and basket buys
- A fee on each Guard installment
- A share of those fees for the creator whose basket was bought

```mermaid
flowchart LR
  Buy["Spot or basket buy"]
  GuardFee["Later: Guard installment fee"]
  Creator["Later: creator share"]
  Buy -.->|not charged now| Creator
  GuardFee -.->|not on mainnet| Creator
```

## 15. Roadmap

```mermaid
flowchart LR
  Now["Now: markets, research, spot and basket buys"]
  Guard["Next, when funded: Guard audit and mainnet"]
  Later["After launch: status page, bounty, RPC failover, mobile"]
  Token["Live: OVELOSFUN on pump.fun"]
  Now --> Guard --> Later
  Token --> Now
```

| Phase | What |
| --- | --- |
| Now | Mainnet markets, research, spot and basket buys, portfolio and P&L, notifications, creator dashboard, guided onboarding |
| Next, when funded | External audit of Ovelo Guard, multisig admin, mainnet deploy, recurring USDC plans |
| After launch | Public status page, bug bounty, paid RPC failover, mobile app |
| Token | `$OVELOSFUN` is live on pump.fun. Its mint and pair are in [Token details](#23-token-details) |

No date is set for mainnet recurring. Engineering milestones: [docs/ROADMAP.md](docs/ROADMAP.md).

## 16. Team

Built by [Amaan Sayyad](https://x.com/amaanbiz) ([@amaanbiz](https://x.com/amaanbiz) on X), CEO of Ovelo ([@ovelofun](https://x.com/ovelofun)), with 6 contractors based in the USA, Europe, Nigeria, Turkey, and India.

The repository and license name Aroma Labs. The GitHub owner is [labsofaroma](https://github.com/labsofaroma).

## 17. Run locally

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev:web
```

Open [http://localhost:3000](http://localhost:3000). Node `24.12.0` and pnpm `10.31.0`. A missing or invalid variable stops boot and lists the names. Never commit `.env*` files except `.env.example`.

```mermaid
flowchart TD
  Install["pnpm install"]
  Env["Copy apps/web/.env.example to apps/web/.env.local"]
  Boot["pnpm dev:web"]
  Check{"Required variables valid?"}
  App["http://localhost:3000"]
  Stop["Boot stops and lists the variable names"]
  Install --> Env --> Boot --> Check
  Check -->|yes| App
  Check -->|no| Stop
```

| Variable | Needed for |
| --- | --- |
| `SOLANA_RPC_URL` | Server mainnet reads, simulation, and broadcast |
| `DATABASE_URL` | Postgres |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits, idempotency, caches |
| `OVELO_TRADE_SECRET` | Quote authorization |
| `JUPITER_API_KEY` | Real trading routes |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Reown connect window |
| `OVELO_TRADING=off` | Pauses trading. Reads stay open |

Every variable is documented in `apps/web/.env.example`. Contract work also needs Rust, Anchor, and Agave `cargo-build-sbf`.

## 18. Verify / tests

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:contracts   # if the program changed
```

| Command | What it does |
| --- | --- |
| `pnpm dev:web` | Next dev server |
| `pnpm build:web` | Production build of the web app |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests |
| `pnpm --filter @ovelo/web test:e2e` | Playwright |
| `pnpm test:contracts` | Contract tests, IDL drift, LiteSVM |
| `pnpm format:check` | Prettier |

```mermaid
flowchart LR
  Lint["pnpm lint"]
  Types["pnpm typecheck"]
  Unit["pnpm test"]
  Contracts["pnpm test:contracts"]
  Lint --> Types --> Unit
  Unit --> Contracts
```

Run the contract suite when the program, IDL, or generated client changes.

## 19. Repo layout

```mermaid
flowchart TB
  Root["ovelo"]
  Web["apps/web"]
  Keeper["apps/keeper"]
  Contracts["packages/contracts"]
  Guard["packages/guard"]
  UI["packages/ui"]
  Config["packages/config"]
  Docs["docs"]
  Root --> Web
  Root --> Keeper
  Root --> Contracts
  Root --> Guard
  Root --> UI
  Root --> Config
  Root --> Docs
  Contracts -->|IDL and Codama client| Guard
  Guard --> Web
  Guard --> Keeper
```

```
apps/
  web/              Next.js app, /api/v1, product features
  keeper/           Recurring-plan keeper
packages/
  contracts/        Ovelo Guard v1 program and tests
  guard/            Generated client, builders, shared Pyth and Jupiter helpers
  ui/               Design tokens and primitives
  config/           Shared TypeScript, ESLint, Prettier, Vitest
docs/               Architecture, protocol, launch runbooks, audit
```

| Path | Responsibility |
| --- | --- |
| `apps/web/features/<feature>` | Product code. Server modules stay under `server/` or `server.ts` |
| `apps/web/server` | Env, logging, RPC, database, rate limits, auth tokens |
| `apps/web/lib/sdk` | Catalog, research, Jupiter, Pyth, basket math |
| `packages/guard` | Guard client. It does not import from `apps/*` |

More reading:

| Doc | What it covers |
| --- | --- |
| [PRODUCT.md](PRODUCT.md) | Product rules and surfaces |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Request path, money path, stores, deployment |
| [docs/litepaper.md](docs/litepaper.md) | Product explanation, with diagrams |
| [docs/ovelo-guard-v1.md](docs/ovelo-guard-v1.md) | Guard program |
| [docs/keeper-operations.md](docs/keeper-operations.md) | Keeper runs and alerts |
| [docs/AUDIT.md](docs/AUDIT.md) | Known issues |
| [SECURITY.md](SECURITY.md) | Private vulnerability reports |
| [AGENTS.md](AGENTS.md) | Contributor rules |

## 20. Security notes

```mermaid
flowchart TD
  Prepare["Server prepares unsigned bytes"]
  Review["User reviews route, fees, minimum, risks"]
  Sign["Wallet signs"]
  Bind["Server checks the signature matches the reviewed bytes"]
  Send["Server submits once"]
  Prepare --> Review --> Sign --> Bind --> Send
```

| Rule | What the build does |
| --- | --- |
| No user keys on the server | The wallet signs every fund movement |
| State-changing routes | Signature, HMAC token, or bearer secret |
| Quote binding | Exact transaction bytes, wallet, and expiry |
| Amounts | Integer units. No float math on amounts that get signed |
| Cluster | Mainnet paths verify the mainnet genesis. Devnet paths verify the devnet genesis |
| Secrets | Never commit a keypair or a real `.env` file |
| Disclosure | Report a vulnerability privately, as described in [SECURITY.md](SECURITY.md) |
| Guard | Not deployed on mainnet. External audit is not complete. Known issues: [docs/AUDIT.md](docs/AUDIT.md) |

`OVELO_TRADING=off` refuses quote, submit, and Action POST. Reads, receipts, and plan closes stay open.

## 21. License

This repository is licensed under the [MIT License](LICENSE). Copyright Aroma Labs.

## 22. Token flywheel

No flywheel is published.

## 23. Token details

| Field | Value |
| --- | --- |
| Name | Ovelo |
| Ticker | `$OVELOSFUN` |
| Chain | Solana |
| Launch venue | [pump.fun](https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump) |
| Mint (CA) | `GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump` |
| Pair | `2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V` |
| Chart | [DexScreener](https://dexscreener.com/solana/2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V) |
| Token program | Token-2022, 6 decimals |
| Supply | 1,000,000,000 at launch. Mint and freeze authority are revoked |

pump.fun's standard launch uses a bonding curve and graduates to PumpSwap when the curve completes. See [pump.fun bonding curve](https://pump.fun/docs/bonding-curve) and [how to create a coin](https://pump.fun/docs/create-coin). Check the mint address before you buy: other tokens can copy the name.

```mermaid
flowchart LR
  Launch["OVELOSFUN on pump.fun"]
  Curve["Bonding curve"]
  Graduate["Graduates to PumpSwap when the curve completes"]
  Launch --> Curve --> Graduate
```

## Disclaimer

Ovelo is software, not a broker, exchange, or investment adviser. Tokenized stocks carry market, liquidity, issuer, and network risk. Nothing here is investment advice. The `$OVELOSFUN` token is separate from the stock tokens a user buys in the app.
