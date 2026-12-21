import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getMarkets } from "../markets/server";
import { getResearch } from "../stock/server";
import {
  fetchCandles,
  getLandingCharts,
  getLandingMarket,
  getLandingResearch,
  resetLandingForTests,
} from "./server";
import { AAPL, marketRow, marketsView, NVDA } from "./test-fixtures";

vi.mock("../markets/server", () => ({ getMarkets: vi.fn() }));
const freshRows = vi.hoisted(() => vi.fn((): unknown => null));
vi.mock("../live/server/feed", () => ({ liveFeed: () => ({ freshRows }) }));
vi.mock("../stock/server", () => ({ getResearch: vi.fn() }));

const NOW = Date.parse("2026-12-21T12:00:00Z");
const bars = (count: number) =>
  Array.from({ length: count }, (_, i) => [
    NOW / 1_000 - (i + 1) * 900,
    1,
    1,
    1,
    140 + i,
    5,
  ]);
const candlesBody = (count = 20) => ({
  data: { attributes: { ohlcv_list: bars(count) } },
});
const poolsBody = (mints: string[]) => ({
  data: mints.map((address) => ({
    attributes: { address },
    relationships: {
      top_pools: { data: [{ id: `solana_pool-${address}` }] },
    },
  })),
});

let asked: string[] = [];
function provider(status = () => 200) {
  asked = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      asked.push(url);
      const body = url.includes("/multi/")
        ? poolsBody(url.split("/multi/")[1]!.split("?")[0]!.split(","))
        : candlesBody();
      return Response.json(body, { status: status() });
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  resetLandingForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Runs a call that waits on timers. */
async function settle<T>(promise: Promise<T>, ms = 5_000): Promise<T> {
  await vi.advanceTimersByTimeAsync(ms);
  return promise;
}

describe("fetchCandles", () => {
  it("returns the last day's closes, oldest first, and drops unusable bars", async () => {
    const list = [
      ...bars(3),
      [NOW / 1_000 - 900, 1, 1, 1, 0, 0],
      [NOW / 1_000 - 2 * 86_400, 1, 1, 1, 9, 0],
    ];
    const fetcher = vi.fn(async () =>
      Response.json({ data: { attributes: { ohlcv_list: list } } }),
    );
    const candles = await fetchCandles("pool", NVDA, fetcher, NOW);
    expect(candles.map((c) => c.c.raw)).toEqual([
      "142000000",
      "141000000",
      "140000000",
    ]);
    expect(candles.at(-1)!.t).toBe(NOW);
  });
});

describe("getLandingCharts", () => {
  it("asks once for many visitors, then serves what it holds", async () => {
    provider();
    const all = await settle(
      Promise.all([1, 2, 3].map(() => getLandingCharts([NVDA, AAPL]))),
    );
    for (const charts of all) expect(Object.keys(charts)).toEqual([NVDA, AAPL]);
    expect(asked).toHaveLength(3);
    await settle(getLandingCharts([NVDA, AAPL]));
    expect(asked).toHaveLength(3);
  });

  it("paces its requests past the first few", async () => {
    provider();
    const mints = ["a", "b", "c", "d", "e"];
    const first = await settle(getLandingCharts(mints));
    expect(Object.keys(first)).toEqual(["a", "b"]);
    expect(asked).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(asked).toHaveLength(6);
    expect(Object.keys(await settle(getLandingCharts(mints)))).toEqual(mints);
  });

  it("backs off after a refusal, however many pages ask, and recovers", async () => {
    let status = 429;
    provider(() => status);
    expect(await settle(getLandingCharts([NVDA]))).toEqual({});
    await settle(getLandingCharts([NVDA]));
    expect(asked).toHaveLength(1);
    status = 200;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(Object.keys(await settle(getLandingCharts([NVDA])))).toEqual([NVDA]);
  });

  it("drops a chart that is too old to be the last 24 hours", async () => {
    let status = 200;
    provider(() => status);
    await settle(getLandingCharts([NVDA]));
    status = 500;
    vi.setSystemTime(NOW + 2 * 60 * 60_000);
    expect(await settle(getLandingCharts([NVDA]))).toEqual({});
  });
});

describe("getLandingMarket and getLandingResearch", () => {
  it("is null while the markets are unavailable", async () => {
    vi.mocked(getMarkets).mockResolvedValueOnce({
      state: "unavailable",
      error: { code: "UPSTREAM_UNAVAILABLE", message: "x" },
    } as never);
    expect(await getLandingMarket()).toBeNull();
    vi.mocked(getMarkets).mockResolvedValueOnce({
      state: "ok",
      data: marketsView(),
    });
    expect((await getLandingMarket())?.board).toHaveLength(2);
  });

  it("starts from what the live feed has seen when that is recent", async () => {
    const view = marketsView();
    freshRows.mockReturnValueOnce(view.rows);
    vi.mocked(getMarkets).mockResolvedValueOnce({
      state: "ok",
      // A partial snapshot: listed, not priced.
      data: { ...view, rows: view.rows.map((r) => ({ ...r, price: null })) },
    });
    const market = await getLandingMarket();
    expect(market?.board).toEqual([NVDA, AAPL]);
    expect(market?.pulse.pricedAssets).toBe(2);
  });

  it("skips pre-IPO tokens and listings without enough closes", async () => {
    const close = { date: "2026-12-18", close: { raw: "1", decimals: 4 } };
    const data = (count: number) =>
      ({
        state: "ok",
        data: {
          asOf: "2026-12-21T12:00:00Z",
          closes: Array(count).fill(close),
          technicals: null,
        },
      }) as never;
    vi.mocked(getResearch)
      .mockResolvedValueOnce(data(3))
      .mockResolvedValueOnce(data(40));
    const research = await getLandingResearch([
      marketRow({ symbol: "OPENAI", kind: "pre-ipo" }),
      marketRow(),
      marketRow({ symbol: "AAPLx" }),
    ]);
    expect(research).toMatchObject({ symbol: "AAPLx", rsi14: null });
    expect(await getLandingResearch([])).toBeNull();
  });
});
