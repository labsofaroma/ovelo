import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withQuotePriority } from "@/lib/sdk/jupiter/quota";
import { asset, iso, mint, NOW, snapshot } from "../../test/fixtures";
import { toMarketsView } from "../../markets/normalize";
import type { LiveMessage } from "../schema";
import { LiveFeed, MAX_STREAMS_PER_IP, TICK_MS } from "./feed";
import { applyPrices, applyTokens, mergeRow } from "./observations";
import { openLiveStream } from "./stream";

const view = toMarketsView(snapshot());
const token = (id: string, usdPrice: number, extra: object = {}) => ({
  id,
  usdPrice,
  priceBlockId: 10,
  liquidity: 90_000,
  mcap: 1_000_000,
  stats24h: { priceChange: 2.5, buyVolume: 200_000, sellVolume: 100_000 },
  ...extra,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW + 60_000);
});
afterEach(() => vi.useRealTimers());

function setup(
  reply: (url: string) => { body: unknown; status?: number; reset?: number },
  current: () => typeof view | null = () => view,
) {
  const urls: string[] = [];
  const feed = new LiveFeed({
    view: current,
    now: Date.now,
    fetcher: () => async (input) => {
      urls.push(String(input));
      const { body, status = 200, reset } = reply(String(input));
      // Not a real Response: reading its body takes real time while the fake clock runs on.
      return {
        ok: status < 400,
        status,
        headers: new Headers(
          reset ? { "x-ratelimit-reset": String(reset / 1_000) } : {},
        ),
        json: () => Promise.resolve(body),
      } as Response;
    },
  });
  return { feed, urls };
}
const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const empty = (url: string) => ({ body: url.includes("/price/") ? {} : [] });
const pulseQuery = { mints: [], pulse: true };
const noop = () => {};

describe("live observations", () => {
  it("lays newer figures over the row and ignores an older block", () => {
    const seen = new Map();
    applyTokens(seen, [token(mint(1), 110)], iso(1_000));
    applyPrices(
      seen,
      { [mint(1)]: { usdPrice: 90, blockId: 9, priceChange24h: 2.6 } },
      iso(2_000),
    );
    const row = mergeRow(view.rows[0]!, seen.get(mint(1)));
    expect(row.price).toEqual({ raw: "110000000", decimals: 6 });
    expect(row.volume24h).toEqual({ raw: "30000000", decimals: 2 });
    expect(row.change24h).toEqual({ raw: "26000", decimals: 4 });
  });

  it("keeps the snapshot when it is newer, and when a figure is missing", () => {
    const seen = new Map();
    applyTokens(seen, [token(mint(1), 110)], iso(-1_000));
    expect(mergeRow(view.rows[0]!, seen.get(mint(1)))).toEqual(view.rows[0]);
    applyTokens(seen, [{ id: mint(2), usdPrice: 0 }], iso(1_000));
    const before = view.rows.find((r) => r.mint === mint(2))!;
    expect(mergeRow(before, seen.get(mint(2)))).toEqual(before);
  });

  it("takes the share reference for xStocks, never over a Pyth quote", () => {
    const payload = (id: string) => ({
      [id]: {
        usdPrice: 101,
        stockData: { id: "xstocks", price: 99, updatedAt: iso(500) },
      },
    });
    const seen = new Map();
    applyPrices(seen, { ...payload(mint(1)), ...payload(mint(3)) }, iso(1_000));
    const rowOf = (n: number) =>
      mergeRow(
        view.rows.find((r) => r.mint === mint(n))!,
        seen.get(mint(n)),
      );
    expect(rowOf(1).reference?.source).toBe("jupiter-stock-data");
    expect(rowOf(3).reference?.source).toBe("pyth");
    const other = { ...view.rows[0]!, issuer: "backpack" as const };
    expect(mergeRow(other, seen.get(mint(1))).reference).toBeNull();
  });
});

describe("LiveFeed", () => {
  it("gives a first render fresh rows only while its last answer is recent", async () => {
    const { feed } = setup(empty);
    expect(feed.freshRows(60_000)).toBeNull();
    const leave = feed.subscribe(pulseQuery, "ip", noop, noop);
    await run(10);
    leave();
    expect(feed.freshRows(60_000)?.length).toBeGreaterThan(0);
    await run(61_000);
    expect(feed.freshRows(60_000)).toBeNull();
  });

  it("polls only while someone watches, one request per tick for all viewers", async () => {
    const { feed, urls } = setup(empty);
    await run(10_000);
    expect(urls).toHaveLength(0);
    const leave = [1, 2, 3].map((n) =>
      feed.subscribe(pulseQuery, `ip${n}`, noop, noop),
    );
    await run(TICK_MS * 3 + 10);
    expect(urls).toHaveLength(4);
    expect(urls[0]).toContain("/tokens/v2/search");
    expect(urls[1]).toContain("/price/v3");
    leave.forEach((stop) => stop());
    await run(TICK_MS * 4);
    expect(urls).toHaveLength(4);
  });

  it("sends the known state at once, then only what changed", async () => {
    let price = 110;
    const { feed } = setup((url) =>
      url.includes("/tokens/")
        ? { body: [token(mint(1), price, { priceBlockId: price })] }
        : { body: {} },
    );
    const got: LiveMessage[] = [];
    feed.subscribe(
      { mints: [mint(1), mint(2)], pulse: true },
      "a",
      (m) => got.push(m),
      noop,
    );
    expect(got[0]?.patches).toHaveLength(2);
    expect(got[0]?.at).toBeNull();
    expect(got[0]?.listings.length).toBeGreaterThan(0);
    await run(1);
    expect(got[1]?.patches.map((p) => p.mint)).toEqual([mint(1)]);
    expect(got[1]?.listings).toEqual([]);
    // DOWNx keeps its snapshot volume (50,000); TESTx now has 300,000.
    expect(got[1]?.pulse?.volume24h).toEqual({ raw: "35000000", decimals: 2 });
    price = 111;
    await run(TICK_MS * 2);
    expect(got.at(-1)?.patches[0]?.price?.raw).toBe("111000000");
    feed.closeAll();
  });

  it("asks only about catalog mints", async () => {
    const { feed, urls } = setup(empty);
    feed.subscribe({ mints: [mint(777)], pulse: false }, "a", noop, noop);
    await run(TICK_MS + 10);
    expect(urls.join()).not.toContain(mint(777));
    feed.closeAll();
  });

  it("walks through every followed mint when one request cannot hold them", async () => {
    const assets = Array.from({ length: 120 }, (_, i) =>
      asset({ mint: mint(i + 1), symbol: `T${i}x` }),
    );
    const big = toMarketsView(snapshot({ assets, baskets: [] }));
    const { feed, urls } = setup(empty, () => big);
    const all = big.rows.map((r) => r.mint);
    feed.subscribe({ mints: all.slice(0, 60), pulse: false }, "a", noop, noop);
    feed.subscribe({ mints: all.slice(60), pulse: false }, "b", noop, noop);
    await run(TICK_MS * 6);
    const asked = new Set(
      urls
        .filter((u) => u.includes("/price/"))
        .flatMap((u) => u.split("ids=")[1]!.split(",")),
    );
    expect(asked.size).toBe(120);
    feed.closeAll();
  });

  it("waits for the provider's window after a 429 and backs off on failures", async () => {
    let status = 429;
    const { feed, urls } = setup(() => ({
      body: {},
      status,
      reset: NOW + 68_000,
    }));
    feed.subscribe(pulseQuery, "a", noop, noop);
    await run(7_900);
    expect(urls).toHaveLength(1);
    status = 500;
    await run(300);
    expect(urls).toHaveLength(2);
    await run(TICK_MS * 2 - 300);
    expect(urls).toHaveLength(2);
    await run(400);
    expect(urls).toHaveLength(3);
    feed.closeAll();
  });

  it("asks nothing while a quote is being built", async () => {
    const { feed, urls } = setup(empty);
    let finish = () => {};
    const quote = withQuotePriority(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    feed.subscribe(pulseQuery, "a", noop, noop);
    await run(TICK_MS * 2);
    expect(urls).toHaveLength(0);
    finish();
    await quote;
    await run(TICK_MS);
    expect(urls).toHaveLength(1);
    feed.closeAll();
  });

  it("caps streams per address and frees them", () => {
    const { feed } = setup(empty);
    const stops = Array.from({ length: MAX_STREAMS_PER_IP }, () =>
      feed.subscribe(pulseQuery, "a", noop, noop),
    );
    expect(() => feed.subscribe(pulseQuery, "a", noop, noop)).toThrow();
    feed.subscribe(pulseQuery, "b", noop, noop)();
    stops[0]!();
    feed.subscribe(pulseQuery, "a", noop, noop);
    feed.closeAll();
    expect(feed.size).toBe(0);
  });
});

describe("openLiveStream", () => {
  it("streams events and ends on abort and on shutdown", async () => {
    const { feed } = setup(empty);
    const abort = new AbortController();
    const open = (signal: AbortSignal) =>
      openLiveStream(pulseQuery, "a", signal, feed);
    const response = open(abort.signal);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    expect(response.headers.get("cache-control")).toContain("no-transform");
    expect(feed.size).toBe(1);
    abort.abort();
    expect(feed.size).toBe(0);
    const text = await response.text();
    expect(text).toMatch(/^retry: 3000\n\ndata: \{"at":null/);
    const other = open(new AbortController().signal);
    feed.closeAll();
    await expect(other.text()).resolves.toContain("data: ");
  });
});
