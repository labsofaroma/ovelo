import "server-only";
import { quoteInProgress } from "@/lib/sdk/jupiter/quota";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { pulseFromRows } from "../../markets/normalize";
import type { MarketRow, MarketsView, Pulse } from "../../markets/schema";
import { lastMarketsView } from "../../markets/server";
import { offlineFetch, upstreamOutageSimulated } from "../../shared/upstream";
import type { LiveMessage, LiveQuery } from "../schema";
import {
  applyPrices,
  applyTokens,
  mergeRow,
  toPatch,
  type Observations,
} from "./observations";

/**
 * The live market feed: ONE Jupiter poller per process, shared by every open page, and running
 * only while someone is watching. Viewers never cost provider requests; they only decide which
 * mints are asked about.
 *
 * It uses Jupiter's keyless host on purpose. The API key's quota is what quotes and swaps
 * run on, and a price ticker must never slow an order down. A quote falls back to the keyless host
 * when the key is spent, so the feed leaves room there and pauses while one is being built. For the
 * same reason it stays out of lib/sdk/markets/http.ts, whose quota gate stalls the catalog
 * refresh.
 */
const HOST = "https://lite-api.jup.ag";
/** At most 3 requests per 10 s: two of the keyless allowance (5) stay free for quotes. */
export const TICK_MS = 3_500;
const MAX_BACKOFF_MS = 30_000;
const REQUEST_TIMEOUT_MS = 6_000;
/** Provider batch sizes. The first covers every listing with meaningful 24h volume. */
const TOKENS_BATCH = 100;
const PRICES_BATCH = 50;
/** Open streams per process and per client address (an address can be a whole mobile network). */
export const MAX_STREAMS = 1_000;
export const MAX_STREAMS_PER_IP = 30;

type Subscriber = LiveQuery & {
  ip: string;
  send: (message: LiveMessage) => void;
  close: () => void;
  sentPatches: Map<string, string>;
  sentListings: Set<string>;
  sentPulse: string;
  sentAt: string | null;
};

export type FeedDeps = {
  view: () => MarketsView | null;
  fetcher: () => typeof fetch;
  now: () => number;
};

const defaults: FeedDeps = {
  view: () => lastMarketsView()?.view ?? null,
  fetcher: () => (upstreamOutageSimulated() ? offlineFetch : fetch),
  now: Date.now,
};

export class LiveFeed {
  private readonly subscribers = new Set<Subscriber>();
  private readonly seen: Observations = new Map();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private turn = 0;
  private offset = 0;
  private failures = 0;
  private lastAt: string | null = null;

  constructor(private readonly deps: FeedDeps = defaults) {}

  get size(): number {
    return this.subscribers.size;
  }

  /** Follow the feed. Returns the unsubscribe function; `close` is called on server shutdown. */
  subscribe(
    query: LiveQuery,
    ip: string,
    send: Subscriber["send"],
    close: () => void,
  ): () => void {
    const sameIp = [...this.subscribers].filter((s) => s.ip === ip).length;
    // "unknown" is every visitor of a host without a trusted proxy, not one of them.
    if (ip !== "unknown" && sameIp >= MAX_STREAMS_PER_IP)
      throw new AppError("RATE_LIMITED", { detail: "live streams per ip" });
    if (this.subscribers.size >= MAX_STREAMS)
      throw new AppError("SERVICE_UNAVAILABLE", { detail: "live streams" });
    const subscriber: Subscriber = {
      ...query,
      ip,
      send,
      close,
      sentPatches: new Map(),
      sentListings: new Set(),
      sentPulse: "",
      sentAt: null,
    };
    this.subscribers.add(subscriber);
    // What is already known, at once; the next tick only sends differences.
    this.publish([subscriber]);
    if (!this.running) {
      this.running = true;
      this.schedule(0);
    }
    return () => {
      this.subscribers.delete(subscriber);
      if (this.subscribers.size === 0) this.stop();
    };
  }

  /**
   * The snapshot's rows with what the feed has seen since, for a first render that is as fresh as
   * the stream. Null when the feed has not answered lately (nobody was watching).
   */
  freshRows(maxAgeMs: number): MarketRow[] | null {
    const view = this.deps.view();
    if (!view || !this.lastAt) return null;
    if (this.deps.now() - Date.parse(this.lastAt) > maxAgeMs) return null;
    return view.rows.map((row) => mergeRow(row, this.seen.get(row.mint)));
  }

  /** End every stream (SIGTERM), so open pages never hold the shutdown drain. */
  closeAll(): void {
    for (const subscriber of [...this.subscribers]) subscriber.close();
    this.subscribers.clear();
    this.stop();
  }

  private stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(delay: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.tick(), delay);
    this.timer.unref?.();
  }

  private async tick(): Promise<void> {
    this.timer = null;
    let delay = TICK_MS;
    try {
      const view = quoteInProgress() ? null : this.deps.view();
      if (view) {
        const started = this.deps.now();
        const wait = await this.poll(view);
        this.failures = 0;
        this.publish([...this.subscribers]);
        delay = Math.max(TICK_MS - (this.deps.now() - started), wait, 250);
      }
    } catch (error) {
      this.failures += 1;
      delay = Math.min(TICK_MS * 2 ** this.failures, MAX_BACKOFF_MS);
      // The first of a run only: an outage must not write a log line every few seconds.
      if (this.failures === 1)
        logger.warn({ err: error }, "live market poll failed");
    }
    // The last viewer may have left, and a new one started another timer, during the request.
    if (this.running && !this.timer) this.schedule(delay);
  }

  /** One provider request. Returns how long the provider asks us to wait before the next. */
  private async poll(view: MarketsView): Promise<number> {
    const tokens = this.turn++ % 2 === 0;
    const mints = tokens ? this.tokenBatch(view) : this.priceBatch(view);
    if (!mints.length) return 0;
    const list = mints.join(",");
    const response = await this.deps.fetcher()(
      tokens
        ? `${HOST}/tokens/v2/search?query=${list}`
        : `${HOST}/price/v3?ids=${list}`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );
    const now = this.deps.now();
    const reset = Number(response.headers.get("x-ratelimit-reset")) * 1_000;
    const untilReset = Math.min(
      Math.max(Number.isFinite(reset) ? reset - now + 100 : 0, 0),
      MAX_BACKOFF_MS,
    );
    // Rate limited is a pause, not an outage: keep the turn and come back in the next window.
    if (response.status === 429) {
      this.turn--;
      return untilReset || TICK_MS * 2;
    }
    if (!response.ok) throw new Error(`Jupiter HTTP ${response.status}`);
    const at = new Date(now).toISOString();
    const payload: unknown = await response.json();
    if (tokens) applyTokens(this.seen, payload, at);
    else applyPrices(this.seen, payload, at);
    this.lastAt = at;
    return response.headers.get("x-ratelimit-remaining") === "0"
      ? untilReset
      : 0;
  }

  /** Highest 24h volume first (the snapshot's own order): what the pulse is made of. */
  private tokenBatch(view: MarketsView): string[] {
    return view.rows
      .filter((row) => row.price)
      .slice(0, TOKENS_BATCH)
      .map((row) => row.mint);
  }

  /**
   * The mints open pages show, topped up with the most traded. Only catalog mints are asked
   * about, so this public endpoint is no proxy for arbitrary tokens. With more followed than one
   * request holds, successive turns walk through all of them.
   */
  private priceBatch(view: MarketsView): string[] {
    const wanted = new Set([...this.subscribers].flatMap((s) => s.mints));
    const followed = view.rows
      .filter((row) => wanted.has(row.mint))
      .map((row) => row.mint);
    if (followed.length > PRICES_BATCH) {
      const start = this.offset % followed.length;
      this.offset = start + PRICES_BATCH;
      return [...followed.slice(start), ...followed.slice(0, start)].slice(
        0,
        PRICES_BATCH,
      );
    }
    return [...new Set([...followed, ...this.tokenBatch(view)])].slice(
      0,
      PRICES_BATCH,
    );
  }

  private publish(targets: Subscriber[]): void {
    const view = this.deps.view();
    if (!view || !targets.length) return;
    const rows = view.rows.map((row) => mergeRow(row, this.seen.get(row.mint)));
    const byMint = new Map(rows.map((row) => [row.mint, row]));
    const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
    const pulse = targets.some((s) => s.pulse) ? pulseFromRows(rows) : null;
    const pulseText = JSON.stringify(pulse);
    for (const target of targets) {
      try {
        this.publishTo(target, byMint, bySymbol, pulse, pulseText);
      } catch (error) {
        // One broken connection must not stop the others.
        logger.info({ err: error }, "live market subscriber dropped");
        this.subscribers.delete(target);
      }
    }
  }

  private publishTo(
    target: Subscriber,
    byMint: ReadonlyMap<string, MarketRow>,
    bySymbol: ReadonlyMap<string, MarketRow>,
    pulse: Pulse | null,
    pulseText: string,
  ): void {
    const movers = new Map<string, MarketRow>();
    if (target.pulse && pulse)
      for (const mover of [
        ...pulse.topVolume,
        ...pulse.gainers,
        ...pulse.losers,
      ]) {
        const row = bySymbol.get(mover.symbol);
        if (row) movers.set(row.mint, row);
      }
    const patches: LiveMessage["patches"] = [];
    for (const mint of new Set([...target.mints, ...movers.keys()])) {
      const row = byMint.get(mint);
      if (!row) continue;
      const patch = toPatch(row);
      // Times are shown to the minute, so a repeated observation is news once a minute. Which
      // of the two Jupiter endpoints repeated it is not news at all.
      const key = JSON.stringify({
        ...patch,
        priceSource: null,
        priceObservedAt: patch.priceObservedAt?.slice(0, 16),
      });
      if (target.sentPatches.get(mint) === key) continue;
      target.sentPatches.set(mint, key);
      patches.push(patch);
    }
    const listings = [...movers.values()].filter(
      (row) => !target.sentListings.has(row.mint),
    );
    for (const row of listings) target.sentListings.add(row.mint);
    const pulseChanged = target.pulse && target.sentPulse !== pulseText;
    if (!patches.length && !pulseChanged && target.sentAt === this.lastAt)
      return;
    if (pulseChanged) target.sentPulse = pulseText;
    target.sentAt = this.lastAt;
    target.send({
      at: this.lastAt,
      patches,
      pulse: pulseChanged ? pulse : null,
      listings,
    });
  }
}

/** On globalThis, like the snapshot it reads: one poller even across separate route bundles. */
const KEY = "__oveloLiveFeed";
export function liveFeed(): LiveFeed {
  const slot = globalThis as unknown as Record<string, LiveFeed | undefined>;
  if (!slot[KEY]) {
    const feed = new LiveFeed();
    slot[KEY] = feed;
    // deploy/graceful.mjs waits for open responses first and runs its hooks after, so a stream
    // has to end on the signal itself.
    process.once("SIGTERM", () => feed.closeAll());
    process.once("SIGINT", () => feed.closeAll());
  }
  return slot[KEY];
}
