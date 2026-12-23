import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchTokenCloses,
  getTokenChart,
  resetTokenChartsForTests,
} from "./chart-server";

vi.mock("../shared/upstream", () => ({
  upstreamOutageSimulated: () => false,
}));

const MINT = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const NOW = Date.parse("2026-12-21T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  resetTokenChartsForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("fetchTokenCloses", () => {
  it("asks Jupiter for the range and drops closes outside it", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        candles: [
          { time: NOW / 1_000 - 2 * 86_400, close: 9 },
          { time: NOW / 1_000 - 900, close: 140 },
          { time: NOW / 1_000 - 1800, close: 0 },
          { time: NOW / 1_000 - 1800, close: 139 },
        ],
      }),
    );
    const candles = await fetchTokenCloses(MINT, "1d", fetcher, NOW);
    expect(candles.map((c) => c.c.raw)).toEqual(["139000000", "140000000"]);
    expect(candles.at(-1)!.t).toBe(NOW);
    const url = String(fetcher.mock.calls.at(0)?.at(0));
    expect(url).toContain("interval=15_MINUTE");
    expect(url).toContain("candles=96");
  });
});

describe("getTokenChart", () => {
  it("reuses a fresh hold instead of asking Jupiter again", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        candles: [
          { time: NOW / 1_000 - 1800, close: 139 },
          { time: NOW / 1_000 - 900, close: 140 },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    await getTokenChart(MINT, "1d");
    await getTokenChart(MINT, "1d");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
