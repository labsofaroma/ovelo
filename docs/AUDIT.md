# Ovelo — Codebase Audit

_Audit date: 13 November 2026. Scope: the whole monorepo (`apps/web` including `lib/sdk`, `packages/anchor`, tooling, CI)._

Severity scale: **Critical** (funds, integrity or an outage) · **High** (security or correctness risk in normal use) · **Medium** (reliability, maintainability) · **Low** (hygiene, polish).

> **Status update after M0 (branch `m0-foundation`, unpushed).** Items below carry a **Status** line: **Addressed**, **Partial** or **Pending (milestone)**. Items without one are unchanged. Baseline numbers in §0 are from the audit date; measured at M0: 1 `tsc` error (not 4) and 5 failing test files (not 8). See [REWRITE-PLAN.md §7](./REWRITE-PLAN.md#m0-status-implemented-on-branch-m0-foundation-not-pushed-not-merged-nothing-deployed).
>
> **M9 (Phase B, branch `phase-b-cutover`):** the prototype is deleted; the M9 lines below close H-4, H-5, H-6, M-5, M-6, M-9 and C-4 with their evidence, record M-12 as partial by decision and L-3 as the owner's license choice.
>
> **M11 (Phase D, branch `m11-launch`):** product gaps 2, 3 and 6 are addressed, 4 gains a fee-share ledger (accounting only), and §5 adds the M11 findings with where each is closed. M11 adds no Critical or High finding. Open Critical and High items stay as at M10: H-7 (`main` protection) and H-8 (CI green), both the owner's P6; C-1, C-2 and H-1–H-3 concern the deleted prototype program (REWRITE-PLAN §11). Ovelo Guard v1's own external audit is M12.
>
> **Milestones were renumbered in M6** (REWRITE-PLAN §7): recurring investing is now **M7**, the Jupiter mainnet contract path **M8**, cutover **M9**, the Jupiter DCA spike **M10** (it took Path B on 2026-11-15: no mainnet DCA, the devnet beta stays; [launch/DCA-SPIKE.md](./launch/DCA-SPIKE.md)), launch features **M11**, and the external audit with Ovelo Guard on mainnet **M12** (when funded). Status lines below use the new numbers.

---

## 0. Snapshot of current state

| Area | State |
|---|---|
| Stack | Next.js 15 App Router + React 18, shared helpers in `apps/web/lib/sdk`, Anchor 1.2 program `ovelo_guard` (devnet), Upstash Redis, Privy + wallet-adapter (v1: wallet-adapter only since Phase A; the prototype keeps Privy until M9), Jupiter, Pyth, Jito |
| Size | ~74k lines of TS/TSX/CSS/Rust across ~500 files |
| Git | **No commits.** Every file is untracked on `main` |
| Tests | JS: 447 tests, 439 pass, **8 fail** (missing files, see §3). Rust: 7 unit tests pass |
| Typecheck | `apps/web` `tsc --noEmit` reports 4 errors, all in tests that import missing modules |
| CI | One workflow (a cron collector) that **cannot run**: it calls `scripts/bot.ts`, which does not exist |
| Mainnet | Spot buys through Jupiter. Recurring buys (SIP/DCA) are **devnet-only** and mint mock stocks |

---

## 1. Smart contract — `packages/anchor/programs/ovelo_guard`

This section is the historical record of the prototype contract in `packages/anchor`, as audited on 13 November 2026. It is kept unchanged.

### C-1 (Critical): anyone can mint any amount of mock stock
`execute_swap` mints `output.minimum_amount_out` of each output mint to the owner. That value is **chosen by the plan creator** in `create_plan` (`instructions/execute_swap.rs`, the `mint_to` loop), and nothing ties it to a price. A user can deposit 1 test KUSD and mint 10¹⁸ xAAPL.
- `funding_mint` is **not pinned to KUSD**. Any mint without a freeze authority is accepted, so a user can create their own worthless mint, fund a plan with it and mint unlimited mock stock.
- The mock mint authority is a **single global PDA** (`[b"mock_mint_authority"]`), so every plan can mint every mock mint.

On devnet this makes portfolios, leaderboards, creator stats and receipts that read these balances meaningless, and it is trivial to abuse.

### C-2 (Critical): there is no real swap path; the program is devnet-mock only
- The `devnet_mock` flag is stored in `Plan` but **never read**. `execute_swap` always mints and then **burns** the collected funding.
- No swap CPI exists (Jupiter, Raydium or Meteora). The name `execute_swap` is misleading.
- `minimum_amount_out` is fixed at creation for up to a year. Against real markets it would either fail forever or give no slippage protection. A real version needs per-execution bounds based on an oracle (Pyth is already in the SDK).

### H-1 (High): missed installments are skipped forever
`due_period` allows only `last_executed_period < index`. If the collector misses period N and runs in period N+1, period N is lost for good. The unit test `schedule_never_replays_or_backfills_and_stops_at_expiry` confirms this is intended, but users are never told, and the UI may show "12 installments" when fewer ran.

### H-2 (High): closing a plan does not revoke the Subscriptions delegation
`close_plan` closes the plan and its staging account, but the owner's token-account delegation to `SubscriptionAuthority` stays in place. Users must revoke it separately, and stale approvals pile up in wallets.

### H-3 (High): the upstream account layout is parsed with hard-coded byte offsets
`validate_subscription` reads the Subscriptions accounts by raw offsets (`98..106`, `3..35`, `139..171`, …) **without checking a discriminator**. The PDA and owner checks limit the damage, but an upstream upgrade that changes the layout would silently misparse. (The `/// CHECK` comment claims "discriminator validated"; that is not true.)

### M-1 (Medium): no room for upgrades in the account layout
`Plan::MAX_SIZE = 197 + 20*42` has no reserved bytes. Adding any field means a realloc migration for every existing plan.

### M-2 (Medium): no admin or safety controls
There is no pause switch, no allow-list of funding mints, no protocol config account, no `security.txt` and no documented upgrade-authority policy. The upgrade authority is presumably one hot key in `~/.config/solana/id.json` (`Anchor.toml`).

### M-3 (Medium): an unused risky feature is enabled
`anchor-lang` is built with `init-if-needed`, which is never used. It invites reinitialization bugs, so remove it.

### M-4 (Medium): stale ABI in the SDK and tests
The SDK still ships Raydium CPMM helpers (`DEVNET_RAYDIUM_CPMM_PROGRAM`, `decodeDevnetCpmmPool`, `quoteDevnetCpmmExactIn`) and `*V2` aliases. The anchor README says the CPMM runtime fixtures "target a historical ABI". The LiteSVM tests do not cover the current minting flow end to end.

### L-1 (Low)
`close_plan` accepts any `rent_payer`. The owner signs, so this is safe, but the rent should simply go to `owner`. There are no events for funding or output mismatches, and `PlanClosed` does not include `owner`.

---

## 2. Web app and API — `apps/web`

### H-4 (High): rate limiting is per instance and can be used to lock everyone out
`middleware.ts` + `createRequestLimiter` keep buckets in a process-local `Map`.
- On Vercel each instance and region has its own map, so the real limit is roughly `120 × instances`.
- When the map reaches 10,000 keys, **every new IP is rejected** (`return Math.ceil(windowMs/1000)`). An attacker who rotates source IPs fills the map and blocks all new visitors for a minute, repeatedly.
- Fix: Upstash Ratelimit (Redis is already a dependency) or Vercel WAF rules, and evict the oldest key instead of failing closed for everyone.

**Status: Addressed in code (M4); Upstash path not verified against a live Redis.** `middleware.ts` now runs on the Node.js runtime and uses `server/ratelimit.ts` (Upstash sliding window, shared across instances and regions) with separate **read** (120/min), **write** (20/min) and **trade** (10/min) buckets per client IP, for prototype and v1 API routes alike. **M5** adds a **creator** bucket (10/min) for challenge issuance and invite redemption, puts every non-GET `/api/v1/actions/*` in the trade bucket, and removes the creator handlers' own limiters (which shared one `"local"` bucket without a trusted proxy). When Redis is unreachable it degrades to a bounded per-process limiter that evicts the oldest key and never rejects every new identifier (tested: `server/ratelimit.test.ts`, `server/middleware.test.ts`). With v1 on in production, a missing Redis fails closed. The old `createRequestLimiter` remains in `lib/server/request-policy.ts` only for its own legacy test, and is deleted at M9. Not verified: 429s from a real Upstash instance (no credentials in M4; the local fallback produced the 429s in tests and E2E).

**M9 (Phase B, `phase-b-cutover`): Closed in code.** The legacy per-instance limiter went with the prototype (`lib/server/request-policy.ts` deleted with `lib/server/**`); every remaining API is `/api/v1` behind the Upstash buckets, and Redis-backed limits are required outside local test runs (`middleware.ts`, `required = !testSwitchesAllowed`). Evidence: `server/route-gates.test.ts` pins the bucket of every method of every route. Not verified against a live Upstash (owner, P3).

### H-5 (High): the devnet faucet can be drained
**Milestone: M7.**
`/api/faucet` has no authentication or CAPTCHA. Its only guard is a **15-second, in-memory, per-wallet cooldown** (`lib/server/faucet.ts`). Generating fresh wallets bypasses it completely, and each claim sends up to 1,000 KUSD + 0.1 SOL. The SOL top-up also swallows every error silently.
- Fix: cooldowns stored in Redis by wallet **and** IP, the Cloudflare Turnstile you already allow in the CSP, a daily budget, and a lower SOL top-up.

**Status: Addressed for v1 on devnet (M7); prototype `/api/faucet` unchanged until M9.** `POST /api/v1/faucet` needs a wallet-signed claim (AGENTS.md rule 2) and a Cloudflare Turnstile token verified server-side; Redis limits one claim per wallet per 24 hours, three per IP per UTC day, and a global daily budget, taken atomically and released when a send fails. It mints a fixed 100 test USD with a devnet-only faucet key that holds the test USD mint authority (never the deployer) and tops up 0.05 SOL only for a low wallet. Every error is logged and returned as `{ code, message }`. Tested in `features/invest/server/faucet.test.ts` and the local-validator E2E (a second claim is refused). Not verified: real Turnstile keys and Upstash on devnet (owner).

**M9 (Phase B): Closed.** The prototype faucet is gone: `/api/faucet` answers 410 GONE (`server/gone.ts`, `server/gone.test.ts`); `POST /api/v1/faucet` (Turnstile, wallet-signed, Redis limits, daily budget) is the only faucet. Evidence: the invest E2E (14/14) on the new paths.

### H-6 (High): permissive CSP
`script-src 'self' 'unsafe-inline'` cancels most XSS protection on a page that signs wallet transactions. `connect-src https: wss:` allows exfiltration to any host. `img-src https:` is broad. Move to nonce-based scripts (Next.js middleware nonces) and an explicit list of connect hosts (RPC, Jupiter, Pyth, Privy, Jito, Upstash is server-side only).

**Status: Addressed for v1 (M4); Partial overall.**
- `/v1/*` and `/api/v1/*` get a per-request nonce CSP from middleware (`server/csp.ts`): `script-src 'self' 'nonce-…' 'strict-dynamic'` with no `'unsafe-inline'`, an explicit `connect-src` derived from configuration (browser RPC and its websocket, Sentry ingest, Plausible) plus the fixed client endpoints (Jupiter, Hermes, Jito, WalletConnect, Turnstile; **Phase A:** Privy removed from v1 `connect-src` and `frame-src`, wallet-only login, pinned by `server/csp.wallet-only.test.ts`), no wildcard schemes, and an `img-src` limited to the issuer logo hosts. All v1 pages trade, and they have their own root layouts, so no prototype script runs there.
- **Still open, M9:** prototype routes keep the old policy. `next.config.mjs` scopes it to non-v1 paths. To tighten them: render the prototype root through a nonce-aware layout (its inline theme script needs the nonce), list the hosts the prototype calls from the browser (its own `/api`, Privy, WalletConnect, Vercel scripts), and drop `'unsafe-inline'`. That is easiest once the prototype pages are deleted at M9.

**M9 (Phase B): Closed.** The prototype's CSP is deleted from `next.config.mjs`; middleware sends the per-request nonce CSP (`script-src 'self' 'nonce-…' 'strict-dynamic'`, no `'unsafe-inline'`, `frame-ancestors 'none'`, explicit `connect-src`) on every route, including 404 and 410 answers. HSTS with `includeSubDomains; preload` on production deployments only; `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `X-Frame-Options` on every path. Evidence: `server/security-headers.test.ts` (page, dynamic page, API, Action, `actions.json`, 410, 404) and the `next start` header check in the Phase B final gate.

**M10 (Phase C): `img-src` hosts.** Commit `2076865` moved the logo hosts into one list, `apps/web/image-hosts.mjs`, which feeds `images.remotePatterns`, the CSP `img-src` and the next/image avatar adapter. `img-src` is now exactly `'self' data: blob: https://xstocks-metadata.backed.fi https://prestocks.com https://backpack.exchange https://static.datapi.jup.ag`; the last host (Jupiter's token-icon CDN) is the one addition, and the issuer's own logo wins over it. Exact `https` hosts only, no wildcard. A logo on any other host renders unoptimized, the CSP blocks it, and the avatar falls back to the ticker tile. Evidence: `server/security-headers.test.ts` pins the directive exactly on every sampled route type; `server/image-hosts.test.ts` (one list in all three places, no wildcard, exact-host matching); `features/shared/components/NextAvatarImage.test.tsx` (unlisted host, no throw, tile fallback).

### M-5 (Medium): internal error messages reach clients
19 API handlers return `error.message` directly (for example `faucet`, `recurring/collect`). RPC errors, keypair-parse failures and Redis errors can leak infrastructure details. Map errors to user-safe codes and log the details on the server.

**Status: Partial (M4 covered the trade and portfolio routes).** Every `/api/v1` handler (`health`, `revalidate`, `trade/quote`, `trade/submit`, `trade/:id`, `portfolio/:wallet`, `prices`) returns only `{ code, message }` through `mapError`. Upstream, RPC and simulation details go to logs, and the user sees fixed, coded messages (`server/errors.ts` gained trade codes; route-contract tests in `features/trade/routes.test.ts` check that an internal error text never reaches the body). The prototype handlers that M4 replaced (`trade/order`, `trade/execute`, `transaction/execute`, `buy-basket`, `bundles/execute`, `bundles/status`, `portfolio`) still serve the prototype until M9 and still return `error.message`. **M5:** the v1 creator routes (`/api/v1/creators/*`) and Actions (`/api/v1/actions/*`) return only `{ code, message }` too, including Action errors (with the Actions headers). The prototype `/api/creators/*` and `/api/actions/*` still return `error.message` until M9; recurring and faucet move in M7.

**M9 (Phase B): Closed.** The prototype handlers that returned `error.message` are deleted (410 GONE); every remaining handler answers errors as `{ code, message }` only. Evidence: `server/route-contract.test.ts` walks every `app/api/v1/**/route.ts`, drives each method to an error with the network disabled, and requires exactly `{ code, message }` (two strings, no stack or upstream text); the health report keeps its documented facts-only shape.

### M-6 (Medium): a requirement on a missing `Origin` header
`allowedOrigin` accepts requests that have no `Origin`, because native apps omit it. That is fine for unauthenticated reads. Make sure every state-changing route also needs a signature or HMAC token, as trade, creator and collector routes already do. **`/api/faucet` does not.**

**Status: Addressed for `/api/v1` (M4); `/api/faucet` still pending (M7).** Every state-changing `/api/v1` route rejects a foreign `Origin` twice: once in middleware (allowlist) and once in the handler (`assertSameOrigin` in `server/http.ts`). `POST /api/v1/trade/submit` also needs the HMAC trade authorization and a valid wallet signature on every authorized message. `POST /api/v1/trade/quote` changes no state and signs nothing. `POST /api/v1/revalidate` needs its bearer secret. A request with no `Origin` is accepted only because of those credentials. Tested in `features/trade/routes.test.ts` and `server/middleware.test.ts`.

**M5:** the creator routes rely on middleware's allowlist alone (their own `assertSameOrigin` fell back to `request.url`, which `next start` rewrites to localhost, the bug M4 fixed in middleware; deleted). Every creator mutation also needs a single-use challenge signed by the wallet (`server/auth/creator.ts`); the v1 Action's receipt callback needs the HMAC trade authorization and is checked against the transaction read back from mainnet. Action paths are deliberately open to any origin (they only prepare owner-signed transactions), like the prototype's. Tested in `server/middleware.creators.test.ts` and `server/middleware.actions.test.ts`.

**M9 (Phase B): Closed.** `/api/faucet` is gone (410). Every state-changing `/api/v1` route needs a signature, an HMAC authorization or a bearer secret, plus the middleware origin allowlist (`server/route-gates.test.ts`, `server/middleware*.test.ts`).

### M-7 (Medium): no real health check or observability
`/api/health` returns a hard-coded `ok`. There is no RPC, Redis or Jupiter probe, no structured logging, no Sentry or OpenTelemetry, and no alerting on collector failures.

**Status: Partial.** Added: `GET /api/v1/health` (RPC genesis and slot lag, Redis, Postgres, with timeouts), pino JSON logs with redaction, and Sentry (no-op without a DSN). **M4:** Jupiter Price v3 and Pyth Hermes probes (`server/health-providers.ts`; keyless or rate-limited Jupiter is `degraded`, and a stale Pyth publish time is `degraded`), plus one structured, redacted log line and a Sentry breadcrumb per trade stage (`server/telemetry.ts`; wallets and signatures become fingerprints). Still pending: alerting (keeper alerts at M7) and OpenTelemetry. The old `/api/health` is unchanged. **Phase A:** the boot schema accepts a real Sentry DSN (dedicated `sentryDsn` schema, `server/env.sentry.ts`; it refused any DSN before), so Sentry can be turned on for `beta.<domain>`; init stays DSN-gated and scrubbed (`observability/sentry-init.test.ts`).

### M-8 (Medium): very large components
`Details.tsx` (1,362 lines), `Account.tsx` (926), `RecurringInvestingPanel.tsx` (864), `BasketBuilder.tsx` (803), `DevnetPlansList.tsx` (757). There is no data-fetching layer (React Query/SWR), and state lives across `localStorage` in seven components. This makes the UI hard to test and to change.

### M-9 (Medium): state stored on disk on serverless
`disk-cache.ts` writes to `.ovelo-cache` or `/tmp`. On Vercel this is per instance and temporary, so cache hit rates are unpredictable. Use Redis or the Next Data Cache for everything.

**Status: Partial (M3).** Every v1 read path (`apps/web/features/*/server.ts`) uses the Next Data Cache (`unstable_cache` with tags `v1:markets` / `v1:research[:mint]`, refreshed by `revalidate` and by `POST /api/v1/revalidate`) and never imports `disk-cache.ts`. An outage is never cached, so the last good snapshot keeps serving with its original timestamp and is labelled stale. The prototype's `lib/server/disk-cache.ts` still serves the prototype routes and is deleted at M9 with them; `server/redis.ts` remains available for M4 caches that need cross-instance locks.

**M9 (Phase B): Closed.** `lib/server/disk-cache.ts` is deleted with the prototype; no code writes to disk for caching (`git grep -n disk-cache -- apps` finds only a comment in `features/markets/server.ts` saying there is none). Reads use the Next Data Cache; locks and idempotency use Redis.

### L-2 (Low)
- HSTS is set twice and has no `includeSubDomains; preload`.
- `lib/metadata.ts` has a TODO for the social preview image (no OG image).
- Mixed code style: some files are Prettier-formatted, some are one-liners (`request-policy.ts`, `trade-authorization.ts`).
- `next lint` is the lint script, but there is no ESLint config or dependency, and `next lint` is deprecated in Next 15.5+.
- `tsconfig.tsbuildinfo` (1 MB) and `.DS_Store` files sit in the tree.
- React 18 with Next 15. Plan the move to React 19.

**Status by item:**
- HSTS set twice, no `includeSubDomains; preload`: **Addressed (M4).** Middleware sends one `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` header on every HTTPS response (prototype and v1), never on loopback HTTP. Preload is a domain-wide commitment: see `docs/M4-DEPLOY.md`.
- No OG image in `lib/metadata.ts`: **Addressed for v1 (M3).** `GET /v1/og.png` is a generated, branded static image (no prices or figures) and every v1 page references it through `features/shared/metadata.ts`, with canonical URLs. The prototype's `lib/metadata.ts` still points at the missing PNG; it is replaced at M9 with the prototype pages.
- Mixed code style: **Partial.** Prettier is configured and enforced for new code only; prototype files keep their style until they are rewritten.
- `next lint` with no ESLint config: **Addressed.** ESLint 9 flat config via `packages/config`, run by `pnpm lint` through Turbo (0 errors; 219 warnings in prototype code).
- `tsconfig.tsbuildinfo` and `.DS_Store` in the tree: **Addressed.** Deleted and ignored (they were never tracked).
- React 18 with Next 15: **Addressed (M4).** React 19.2.9 across `apps/web` and `packages/ui`, with peer ranges checked.

---

## 3. Repository, tooling and CI

### C-3 (Critical): the repository references files that do not exist
| Reference | Where | Missing |
|---|---|---|
| `apps/mobile` | root `package.json` (`dev:mobile`, `typecheck`, `test:upgrade`), `pnpm.overrides` (react-native, metro), `patches/@expo__cli` | whole app |
| `scripts/bot.ts` | `keeper:trigger`, `.github/workflows/*` | yes |
| `scripts/dev-api-tunnel.mjs`, `create-devnet-xstocks.cjs`, `check-client-secrets.mjs`, `audit-devnet-recurring.mjs` | scripts and tests | yes |
| `tests/` (root) | `pnpm test` | yes |
| `docs/actions-and-collector.md`, `docs/ovelo-guard-protocol.md`, `PRODUCT.md`, `AGENTS.md` | `.env.example`, anchor README, `.21st/DESIGN.md` | **now created** (the two prototype docs were removed again in M9 with the prototype) |

As a result `pnpm typecheck`, `pnpm test`, `pnpm test:upgrade` and the cron workflow all fail.

**Status: Addressed** (the references are gone; the missing scripts are not recreated).
- `apps/mobile` removed from the root scripts, `typecheck`, the `react-native`/`metro` overrides and `.npmrc`; `patches/@expo__cli` deleted.
- `keeper:trigger`, `dev:api-tunnel` and `devnet:create-xstocks` removed (replacements planned: keeper on QStash and devnet provisioning in M6).
- `pnpm typecheck` and `pnpm test` run green. 16 tests are skipped, each marked `TODO(milestone)` ([list](./REWRITE-PLAN.md#m0-status-implemented-on-branch-m0-foundation-not-pushed-not-merged-nothing-deployed)). `check-client-secrets.mjs` and `audit-devnet-recurring.mjs` are still missing; their tests return in M4 and M6.

### C-4 (Critical): the recurring collector does not actually run
**Milestone: M7.**
The GitHub Action runs every 10 minutes, fails at `scripts/bot.ts` and burns Actions minutes. GitHub cron is also best-effort; delays of 10–60 minutes are common. Combined with H-1, users lose installments. Use Vercel Cron or Upstash QStash calling `GET /api/recurring/collect` with the bearer secret, plus alerting.

**Status: Addressed for v1 on devnet in code (M7); real devnet run pending the owner's deploy and accounts.** The broken `recurring-bot.yml` workflow is deleted. `apps/keeper` is a QStash-triggered service (signature verified with the current and next keys) that executes due v1 plans oldest period first, posts fresh, fully verified Pyth prices, and records skipped periods instead of losing them silently; leases, retries with backoff, a dead-letter list with a CLI, and de-duplicated alerts (failed, skipped, low balance, Hermes, RPC, dead-letter growth) to a Slack or Discord webhook. Verified on a local validator (`pnpm --filter @ovelo/web e2e:invest`); see [keeper-operations.md](./keeper-operations.md). The prototype collector route still serves the prototype until M9.

**M9 (Phase B): Closed for the prototype collector.** The prototype collector (`/api/recurring/collect`, `lib/server/recurring-*`) is deleted; its paths answer 410. `apps/keeper` is the only executor (devnet today; mainnet keeper at M12).

### H-7 (High): no version control history
Nothing is committed. There is no rollback, no review and no blame. Make a first commit now.

**Status: Addressed locally; protection pending.** The repo has history (`e85d128`), the `prototype-final` tag, and the M0 work as small commits on `m0-foundation`. Pending: pushing the tag and branch, and a branch-protection rule on `main` (needs your go-ahead).

### H-8 (High): no CI quality gate
No workflow runs typecheck, tests, `cargo test`, `anchor build`, IDL sync check, lint or `pnpm audit`.

**Status: Partial.** `ci.yml` (install, format, lint, typecheck, tests, build, informational `pnpm audit`) and `contracts.yml` (`cargo test` and an IDL-drift check) are written; both pass their steps locally but **have not run on GitHub** yet. Not in CI: `anchor build`, the LiteSVM runtime tests (they need SBF fixtures), Playwright and Lighthouse (later milestones).

### M-10 (Medium): tests reach into another package's `node_modules`
_Fixed:_ three web tests imported `packages/sdk/node_modules/@solana/kit-v1`. The SDK is now part of the web app and they import `@solana/kit-v1` normally.

### M-11 (Medium): an outside developer's machine path is committed
`.codex/hooks.json` points at `/home/utkarsh/.agents/...`. Remove it or make it opt-in per developer.

**Status: Addressed.** `.codex/` deleted and ignored (it was never tracked).

### M-12 (Medium): two Solana SDK generations side by side
`@solana/web3.js` v1, `@solana/kit` 3.x (web) **and** 7.1.1 (sdk) **and** `kit-v1` aliased to 8.3.0. This bloats the bundle and invites type mismatches. Pick one kit version.

**Status: Partial (one kit addressed in M2; web3.js v1 still in server code).** Checked in M4:
- **One `@solana/kit`:** `apps/web` depends on `@solana/kit` 7.1.1 only, enforced by `lib/sdk/sdk-rules.test.ts`. The lockfile still carries 5.5.1 (transitive, via Privy → `x402` / `@coinbase/cdp-sdk`) and 6.10.0 (dev only, via `litesvm` in `packages/anchor`). Neither is imported by app code. `kit-v1` (8.3.0) is gone.
- **web3.js v1:** in the v1 client bundle it is confined to the wallet bridge (`features/wallet`, M4). It is **not** yet gone elsewhere. Server-side it is still used by `lib/sdk` (`baskets/mainnet.ts`, `baskets/bundle.ts`, `jupiter/simulate.ts`, `jupiter/route-plan.ts`, `core/mint-precision.ts`, `pyth/solana.ts`, `markets/sources/backpack.ts`, plus the prototype-only `guard/*` and `subscriptions/*`) and by `server/rpc.ts` (`Connection`). The prototype uses it in about 40 files. Moving those server modules to kit is open work; the prototype files go at M9.

**M9 (Phase B): Partial, by decision.** `@solana/web3.js` v1 stays in the trade server (`features/trade/server`, `lib/sdk/{baskets,jupiter,core,pyth,markets}`) and in the wallet bridge (`features/wallet`): the wallet adapter needs it, and rewriting the money path before a public launch is the wrong risk. Removed: the prototype's ~40 web3.js files, `@solana/kit` 5.5.1 (Privy's transitive copy) and 6.10.0 (`packages/anchor`'s `litesvm`) with their packages. One `@solana/kit` (7.1.1) in app code (`lib/sdk/sdk-rules.test.ts`). **Post-launch item:** migrate the trade server and `lib/sdk` to kit.

### L-3 (Low)
- `.gitignore` hides many internal docs (`docs/audits/`, `docs/deployment.md`, `TODO.md`). Fine, but contributors then lack them, so keep public summaries.
- No `LICENSE`, `CODEOWNERS`, PR template, Dependabot/Renovate or `engines` field.

**Status: Partial.** Added: `CODEOWNERS`, PR template, Dependabot config and the `engines` field. `LICENSE` is a **placeholder**; the license is still to be chosen. Hidden internal docs: unchanged.

**M9 (Phase B): Partial (owner).** `LICENSE` is still a placeholder: choosing the license is the owner's decision (listed in the Phase B open items). Everything else in L-3 is addressed.

**2026-12-23:** `LICENSE` is the MIT License. Copyright Aroma Labs.

---

## 4. Product gaps

1. **Recurring investing works only on devnet.** This is the product's main promise and is not shippable yet.
2. **No notifications** (email, push or Telegram) for executed or failed installments.

   **Status: Addressed (M11), email off by decision.** Web push and Telegram behind a `NotificationChannel` interface with local fakes, a wallet-signed opt-in per channel, and an outbox with retries, back-off, a lease and dead-lettering (`features/notifications`). Events: trade confirmed, failed or not seen to confirm; creator basket bought; and, labelled devnet, a test-plan round ran, failed or has too little balance (written by the devnet keeper in the same step). No email address is collected.
3. **No portfolio history or P&L for real holdings.** Basket performance exists, but cost basis per wallet does not.

   **Status: Addressed (M11) for purchases made through Ovelo.** Average cost from confirmed receipts and the exact fills of their transactions, in bigint; anything else is "cost basis unknown" with the reason; per holding, per basket and in totals that say what was left out; a CSV for the signed-in wallet (`features/portfolio/pnl`). Realized P&L is not shown: Ovelo records no sales.
4. **The creator economy is invite-only** with multi-use, never-expiring invite codes and no reward mechanism.

   **Status: Addressed for v1 invites (M5); rewards still open.** v1 invites are rows in Postgres holding only the SHA-256 of the code, **single-use by default** (`--uses` up to 100) and **always expiring** (1–90 days; an invite without an expiry is refused, fail closed). Redemption is one transaction: a conditional `UPDATE … uses < max_uses AND expires_at > now()` plus the `creators` row, and it must be signed by the wallet being registered. Proven by a 25-way parallel redemption on PGlite and, in M5b, on real Postgres through the Neon driver (25 connections, exactly one succeeds: `features/creators/invites.postgres.test.ts`), and by the creator E2E refusing a used invite. Codes come only from the admin CLI (`scripts/create-invite.ts`, printed once). The prototype's `CREATOR_INVITE_CODES` flow still serves the prototype `/creators` page until M9. Still open: any reward mechanism (no product decision yet), and creator usage is now measured from confirmed receipts (`features/creators/stats.ts`), never self-reported.
5. **No compliance layer**: no geo-restriction for tokenized securities (xStocks are not available to US persons), no terms acceptance gate before trading, no clear risk disclosure on each trade.

   **Status: Mechanism built for v1 (M9 compliance gate, branch `launch-prep`); counsel's final texts and country list still open.** IP geo-blocking at every trading entry point (middleware plus a route re-check on quote, submit and the Action POST; the Action GET shows `disabled`), from Vercel's `x-vercel-ip-country` trusted only behind the trusted proxy, failing closed when the country is missing. A wallet-signed terms acceptance (version + SHA-256, single-use nonce, Postgres migration `0004`) is required before every quote and again after a version bump. A risk disclosure wraps the confirm controls of every live trade review and travels in the Action description. Copy is placeholder pending counsel; IP geolocation is not identity verification. Details and limits: [launch/COMPLIANCE.md](./launch/COMPLIANCE.md). **Phase A (branch `phase-a-beta`):** the devnet invest review now carries the `recurring-devnet` disclosure; a private-beta access gate (invite or allowlist, wallet-signed, fail closed; [launch/BETA-ACCESS.md](./launch/BETA-ACCESS.md)) sits between the location and terms checks; and per-trade and per-wallet daily caps in raw USDC units are enforced at quote and submit ([launch/TRADE-CAPS.md](./launch/TRADE-CAPS.md)). The edge now matches normalised paths, closing a fail-open where `//api/v1/trade/quote` skipped the middleware gates (handlers always re-checked).
   **M11:** a fee-share ledger records each creator-basket order, accounting only. The published platform fee is 1%; collection is off, so the recorded fee is 0. Rewards and payouts are still open (5b).
6. **No onboarding funnel analytics** (consent-gated Plausible exists, with no event plan).

   **Status: Addressed (M11).** `/get-started`, and four consent-gated events with no wallet address: `onboarding_step_viewed`, `wallet_connected`, `first_quote`, `first_buy_confirmed` (with the time to first basket buy as a bucket). The fork E2E times the flow against the < 2 min target.
7. **The mobile app is referenced but missing.**

---

## 5. M11 findings (branch `m11-launch`)

### M11-1 (Medium): user-supplied push endpoints are server-side request targets
A browser push subscription's `endpoint` is a URL chosen by the client, and the worker POSTs to it, so an attacker could make the server send requests to internal hosts (SSRF).
**Status: Closed in M11.** `allowedPushEndpoint` (`features/notifications/server/channels/webpush.ts`) accepts only https URLs on the known push services, with no port and no credentials. It is checked at the challenge, at the opt-in and again at delivery; requests use `redirect: "error"` and a 10 s timeout. Tests: `webpush.test.ts`, `routes.test.ts`.

### M11-2 (Low): at-least-once delivery can repeat a Telegram message
If a worker dies after sending and before recording the outcome, the lease expires and the message is sent again. Web push dedupes on the receiver (the notification `tag` is the event id); Telegram cannot.
**Status: Accepted (beta).** Bounded by the 60 s lease and the per-row attempt guard. A delivery that keeps dying is dead-lettered after 6 attempts (`lease_expired`), never retried forever (`outbox.test.ts` properties).

### M11-3 (Low): the receipt scan reads at most 500 orders per kind and run
Orders from subscribed wallets beyond 500 in the last 24 hours would not be scanned in that run, newest first.
**Status: Accepted (beta scale).** The scan is idempotent and runs every minute; raise the limit or add a cursor before the public launch if volume needs it.

### M11-4 (Low): receipts store quoted, not executed, output amounts
A cost basis from receipts alone would use quotes.
**Status: Closed in M11.** P&L reads the exact fill from each confirmed transaction (token-balance change, read-only, cached), and marks a mint "not read yet" until it has (`features/portfolio/pnl/fills.ts`).

### M11-5 (Low): Blink attribution did not exist before M11
Receipts do not say whether a buy came through the Action.
**Status: Closed from 2026-11-15.** The Action confirm callback records it (`0008_purchase_channels`). Earlier buys are shown as "not recorded" on the dashboard, never counted as app buys.

## 6. Phase H findings: self-host (branch `deploy-hostinger`)

The full self-host threat table (S1–S12, each with its control and proof) is in [audit/threat-model.md](./audit/threat-model.md#self-host-deployment-phase-h-hostinger-vps-behind-cloudflare). These are the findings Phase H fixed in the code that existed before it:

### PH-1 (High): production refusals depended on `VERCEL_ENV`
Off Vercel, `VERCEL_ENV` is unset, so a self-hosted production boot would accept test switches, a fork genesis, a Jupiter stand-in, the E2E wallet, localnet, Turnstile test secrets and missing caps.
**Status: Closed in Phase H.** `server/platform.ts` answers the platform and the deploy environment. A production boot with no answer, or a contradictory one, is refused, and the production rules apply to self-host production and beta (`server/platform.test.ts`).

### PH-2 (High): forwarded headers spoofable behind Cloudflare
With `OVELO_TRUST_PROXY=true` behind Cloudflare, the client IP (`X-Real-IP`, `X-Forwarded-For`) and the country (`x-vercel-ip-country`) came from headers that Cloudflare passes through, so the geo gate and per-IP limits could be bypassed. Without it, every visitor shared one rate-limit key.
**Status: Closed in Phase H.** `OVELO_PROXY_MODE` with a `cloudflare` mode (`CF-Connecting-IP` and `CF-IPCountry` only), the origin lock, and one header parser (`server/proxy.ts`, `server/origin-lock.ts`). `OVELO_TRUST_PROXY` now refuses to boot.

### PH-3 (Medium): the public health report described the deployment
`/api/v1/health` returned latencies, slots, upstream HTTP statuses and whether API keys were set.
**Status: Closed in Phase H.** The body is statuses only, plus the RPC failover facts the alerts need (`server/health-public.ts`). The full report is logged.

### PH-4 (Low): no bounded shutdown
A restart could cut in-flight requests at once.
**Status: Closed in Phase H** for self-host: a 65 s drain (`deploy/graceful.mjs`). Vercel manages its own.

See [ROADMAP.md](./ROADMAP.md) for the v1 rebuild plan.
