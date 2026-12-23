# Ovelo litepaper

Tokenized equities on Solana. Own real stocks from your own wallet.

Version 1.1 · December 2026 · [ovelo.fun](https://ovelo.fun) · Published PDF: [apps/web/public/litepaper.pdf](../apps/web/public/litepaper.pdf)

![Ovelo](../apps/web/public/images/ovelo-mark.svg)

Logos identify a network, token, wallet, issuer, company, or data source. They are not a partnership or endorsement.

## 01 · Abstract

Ovelo lets a person research tokenized stocks on Solana, then buy a single name or a themed basket. Purchases are routed through Jupiter. The stock tokens go into the user's own wallet.

Ovelo never holds user funds or keys. The server prepares and checks each transaction. The user's wallet signs it.

| Network | Custody | Routing | Status |
| --- | --- | --- | --- |
| ![Solana](../apps/web/public/images/integrations/solana.webp) Solana mainnet | The user's own wallet | ![Jupiter](../apps/web/public/images/integrations/jupiter.png) Jupiter | Beta at [ovelo.fun](https://ovelo.fun) |

`$OVELO` has not launched. A Solana launch on pump.fun in default mode is planned. No mint, chart, or buy link is published.

## 02 · The problem

People who hold dollars on-chain cannot easily own the companies they follow. Tokenized stocks exist on Solana. Buying them well is still hard.

| Gap | What happens today |
| --- | --- |
| Access | Retail investors outside the US often face high broker fees, minimums, or no access |
| Custody | Most stock apps, and many crypto platforms, hold the user's assets |
| Tooling | A wallet and a DEX can swap a token. They do not provide research, baskets, a known cost basis, or recurring plans |
| Trust | Automated investing usually needs a deposit in a vault the operator controls. Jupiter's on-chain Recurring API rejects xStocks because those mints are Token-2022 |

### Who Ovelo serves

| Reader | What they need |
| --- | --- |
| Crypto-native savers | Equity exposure from USDC, without a broker |
| Investors outside the US | A way to reach US stocks when local access is poor |
| Creators and curators | Baskets an audience can buy in one click, including Solana Blinks |

## 03 · The product

Ovelo is a web app for any standard Solana wallet. There is no email login and no embedded wallet.

| Mode | What it is | Network |
| --- | --- | --- |
| Mainnet spot purchase | A real buy of tokenized stocks, paid in USDC, USDT, or SOL, routed through Jupiter | Mainnet |
| Paper practice | Simulated trades kept in the browser | None |
| Recurring investing | Designed for Ovelo Guard. The public site keeps it off until Guard is on mainnet | Not live on mainnet |

A user can research a catalog of tokenized stocks, buy one stock or a themed basket in one review, track holdings and profit and loss from confirmed Ovelo purchases, start from a guided first buy, publish baskets as an invited creator, and turn on web push or Telegram. Prices, charts, and news show their source and time. Stale data is marked stale. An unknown cost basis stays labelled unknown.

### Payment tokens and wallets

| Token | Role |
| --- | --- |
| ![SOL](../apps/web/public/token-logos/sol.png) SOL | Payment token and network fees |
| ![USDC](../apps/web/public/token-logos/usdc.png) USDC | Payment token |
| ![USDT](../apps/web/public/token-logos/usdt.svg) USDT | Payment token |

| Wallet | Role |
| --- | --- |
| ![Phantom](../apps/web/public/images/integrations/phantom.webp) Phantom | Example standard Solana wallet |
| ![Solflare](../apps/web/public/images/integrations/solflare.webp) Solflare | Example standard Solana wallet |
| ![Backpack](../apps/web/public/images/integrations/backpack.webp) Backpack | Example standard Solana wallet |
| ![WalletConnect](../apps/web/public/images/integrations/walletconnect.webp) WalletConnect | Wallet connection |

Any standard Solana wallet can sign. The names above are examples the app already identifies.

### Issuers and company marks

| Issuer | Role |
| --- | --- |
| ![xStocks](../apps/web/public/images/integrations/xstocks.webp) xStocks | Tokenized stocks issued by Backed |
| ![PreStocks](../apps/web/public/images/integrations/prestocks.webp) PreStocks | Pre-IPO exposure, labelled as such |
| ![Backpack](../apps/web/public/images/integrations/backpack.webp) Backpack | Exchange listings matched to a Solana mint only when the mapping is unambiguous |

![NVIDIA](../apps/web/public/company-logos/nvda.webp) ![Apple](../apps/web/public/company-logos/aapl.webp) ![Microsoft](../apps/web/public/company-logos/msft.webp) ![Amazon](../apps/web/public/company-logos/amzn.webp) ![Alphabet](../apps/web/public/company-logos/googl.webp) ![Tesla](../apps/web/public/company-logos/tsla.webp) ![Meta](../apps/web/public/company-logos/meta.webp) ![JPMorgan](../apps/web/public/company-logos/jpm.webp)

Company and fund marks identify the underlying asset. They do not mean those companies issued the tokens or endorsed Ovelo.

## 04 · How a buy works

```mermaid
sequenceDiagram
  actor User
  participant Wallet as User wallet
  participant App as Ovelo app
  participant Jupiter
  participant Solana
  User->>App: Choose stock or basket
  App->>Jupiter: Prices and route
  Jupiter-->>App: Route and minimum
  App->>Solana: Simulate unsigned tx
  App-->>User: Review route, fees, risks
  User->>Wallet: Sign
  Wallet-->>App: Signed transaction
  App->>Solana: Submit once
  Solana-->>App: Confirmation
  App-->>User: Receipt in the wallet
```

A basket that needs several transactions is sent as one Jito bundle, or not at all. The quote is tied to the exact transaction bytes, the wallet, and an expiry. Altered bytes are refused, and a request is never broadcast twice.

## 05 · Architecture

```mermaid
flowchart TB
  Wallet["User wallet holds tokens and signs"]
  App["Ovelo app prepares, checks, records"]
  Jupiter["Jupiter routes"]
  Pyth["Pyth prices"]
  Store["Postgres and Redis"]
  Chain["Solana mainnet"]
  Wallet -->|signed transaction| App
  App -->|unsigned transaction| Wallet
  App --> Jupiter
  App --> Pyth
  App --> Store
  App -->|submit signed transaction| Chain
  Jupiter --> Chain
```

```mermaid
flowchart TB
  subgraph offchain["Off chain"]
    Web["Web app and API"]
    Keeper["Keeper for due Guard installments"]
  end
  subgraph onchain["On chain"]
    Guard["Ovelo Guard, not on mainnet"]
    Subs["Subscriptions allowance"]
    Swap["Jupiter swap"]
    Oracle["Pyth price"]
  end
  Web --> Guard
  Keeper --> Oracle
  Keeper --> Guard
  Guard --> Subs
  Guard --> Swap
```

| Part | What it does |
| --- | --- |
| Ovelo app | Builds and checks buys, enforces caps and terms, writes receipts |
| User wallet | Signs every transaction and holds the payment token and the stock tokens |
| ![Jupiter](../apps/web/public/images/integrations/jupiter.png) Jupiter | Routes each swap |
| ![Pyth](../apps/web/public/images/integrations/pyth.png) Pyth | Supplies stock price references where a feed exists |
| Ovelo Guard | Runs recurring plans. Not on mainnet. The repository holds the devnet build |
| Keeper | Finds due plans, posts a fresh Pyth price, and asks Guard to execute. It cannot change a plan |

![Solana](../apps/web/public/images/integrations/solana.webp) Solana · ![Jupiter](../apps/web/public/images/integrations/jupiter.png) Jupiter · ![Pyth](../apps/web/public/images/integrations/pyth.png) Pyth · ![Yahoo Finance](../apps/web/public/images/integrations/yahoo-finance.webp) Yahoo Finance · ![Solscan](../apps/web/public/images/integrations/solscan.webp) Solscan

## 06 · Research and charts

```mermaid
flowchart TD
  Page["Stock page"]
  Token["Jupiter token closes"]
  Share["Underlying share history"]
  Research["Company research"]
  Page --> Token
  Token -->|enough closes| Chart["Token chart"]
  Token -->|no token closes| Share
  Share --> Fallback["Share chart, labelled as the share"]
  Page --> Research
  Research --> Facts["Company facts with source and time"]
```

Charts are drawn from observed closes. If Jupiter returns no token closes, the page shows the underlying share history when that history was observed, labelled as the share and in the reported currency. Company research maps the issuer ticker to the symbol the research provider publishes.

## 07 · Ovelo Guard

Ovelo Guard is the Solana program for recurring plans. The owner approves a bounded recurring allowance once. Each period, Guard pulls one installment and turns it into the plan's stocks, at a price bounded by Pyth. The stocks land in the owner's token accounts.

```mermaid
sequenceDiagram
  actor Owner
  participant Guard as Ovelo Guard
  participant Subs as Subscriptions
  participant Keeper
  participant Pyth
  participant Jupiter
  Owner->>Subs: Approve bounded allowance
  Keeper->>Pyth: Post fresh price
  Keeper->>Guard: Execute due period
  Guard->>Subs: Pull one installment
  Guard->>Jupiter: Swap each leg
  Jupiter-->>Guard: Stock tokens
  Guard-->>Owner: Deliver to owner accounts
  Guard-->>Keeper: Accept if floor is met
```

| Protection | Rule |
| --- | --- |
| Oracle floor | A swap must deliver at least the Pyth price minus the plan's slippage limit. On the mainnet path, a price older than 20 seconds, or with a wide confidence band, is refused |
| Exact accounting | Exactly one installment leaves the owner's account |
| Order of periods | The oldest due period runs first. Periods missed beyond the catch-up window are recorded as skipped |
| Isolated signer | Jupiter is called by a separate swap authority. The plan account never signs a route |
| Token checks | Token-2022 settings are checked at registration and at every execution |
| Integer math | Amounts use checked integer math |

A mainnet plan, as specified, uses USDC, a period of one hour or longer, up to 366 days in total, and 1 to 20 stocks with weights. The owner can pause, resume, or close the plan. Closing always works.

Guard is not on mainnet, and its external audit is not complete. The public site keeps recurring investing off until that mainnet launch. Ovelo waits for its own program because Jupiter's on-chain Recurring API does not support xStocks, and its successor holds deposits in a vault Jupiter controls.

## 08 · Security and trust

| Rule | What the app does |
| --- | --- |
| No keys on the server | Ovelo builds unsigned transactions. The wallet signs them |
| Checked before signing | Only verified stock tokens. Each Jupiter route is reviewed against a known program schema. Unknown swap types are refused. Every transaction is simulated on mainnet first |
| What you sign is what was reviewed | Each quote carries an authorization tied to the exact bytes, the wallet, and an expiry |
| All or nothing for baskets | A basket that needs several transactions is sent as one Jito bundle, or not at all |
| Launch limits | Beta caps are $50 per purchase and $200 per wallet per UTC day. An emergency switch pauses trading while reads and receipts stay open |
| Compliance at the door | Trading is blocked in restricted locations and fails closed when the location is unknown. Each wallet signs the terms before its first quote |
| Honest data | Prices, returns, and creator figures are never invented |

## 09 · Competition

| | Self-custody | Research | Baskets | Recurring | Creators |
| --- | --- | --- | --- | --- | --- |
| Traditional brokers | No | Yes | Some | Yes | No |
| Exchange stock tokens | No | Limited | No | Some | No |
| Raw DEX swaps | Yes | No | No | No | No |
| Ovelo | Yes | Yes | Yes | Not on mainnet yet | Yes |

Supply exists: tokenized equities on Solana. Rails exist: Jupiter, Pyth, and standard wallets. The consumer front door is the missing product layer.

## 10 · Revenue

| Item | Current build |
| --- | --- |
| Platform fee | 1%. Collection is off. Production boot refuses a non-zero encoded fee |
| Creator fee share | Off. No payout exists |
| `$OVELO` | Not launched. No mint is published |
| Beta caps | $50 per purchase and $200 per wallet per UTC day, in the beta configuration |

The pitch deck describes the model: a 1% fee on spot and basket buys, a fee on each Guard installment, and a creator share of fees on baskets they bring in. Collection is off now.

## 11 · Roadmap

```mermaid
flowchart LR
  Now["Now: markets, research, spot and basket buys"]
  Guard["Next, when funded: Guard audit and mainnet"]
  Token["Planned: OVELO on pump.fun default mode"]
  Later["After launch: status page, bounty, RPC failover, mobile"]
  Now --> Guard --> Later
  Now --> Token
```

| Phase | What |
| --- | --- |
| Now | Markets, research, spot and basket buys, portfolio and P&L, notifications, creator dashboard, guided onboarding |
| Next, when funded | External audit of Ovelo Guard, multisig admin, mainnet deploy, recurring USDC plans |
| Token | Launch `$OVELO` on Solana through ![pump.fun](../apps/web/public/images/integrations/pumpfun.webp) pump.fun in default mode, Mayhem Mode off. Publish the mint only after launch |
| After launch | Public status page, bug bounty, paid RPC failover, mobile app |

No date is set for mainnet recurring or for the token launch. A pump.fun coin, if launched, is separate from the stock tokens a user buys in the app.

## 12 · Risks

| Risk | What it means |
| --- | --- |
| Issuer | Tokenized stocks are issued by third parties, such as Backed for xStocks. Their value depends on the issuer holding the underlying shares |
| Market | Stock prices move. A user can lose money. A suggested basket is a starting point, not a recommendation |
| Smart contract | Jupiter, Pyth, Subscriptions, and Ovelo Guard can contain bugs. Guard is not on mainnet and has not completed its external audit |
| Oracle and liquidity | Share feeds update in US market hours. Thin liquidity can make a swap fail its price floor |
| Availability | Tokenized stocks are not offered to US persons or in some other jurisdictions. Ovelo blocks trading in restricted locations |
| Beta | Trade caps are in place. Mainnet recurring is not offered |
| Token launch | A future `$OVELO` coin, if launched, carries its own market risk and is not a claim on the app's stock tokens |

Ovelo is software, not a broker, exchange, or investment adviser. Nothing in this paper is investment advice.

## Links

- Website: [https://ovelo.fun](https://ovelo.fun)
- Demo: [https://www.youtube.com/watch?v=38mGVvZKGE0](https://www.youtube.com/watch?v=38mGVvZKGE0)
- GitHub: ![GitHub](../apps/web/public/images/integrations/github-ink.png) [https://github.com/labsofaroma/ovelo](https://github.com/labsofaroma/ovelo)
- X: ![X](../apps/web/public/images/integrations/x-ink.png) [https://x.com/ovelofun](https://x.com/ovelofun)
- Telegram: ![Telegram](../apps/web/public/images/integrations/telegram.webp) [https://t.me/ovelofun](https://t.me/ovelofun)
- Discord: ![Discord](../apps/web/public/images/integrations/discord.webp) [https://discord.gg/XsC6dzZ8EC](https://discord.gg/XsC6dzZ8EC)
