import { beforeEach, describe, expect, it, vi } from "vitest";
import { toMarketsView } from "../markets/normalize";
import { snapshot } from "../test/fixtures";

const markets = vi.hoisted(() => ({
  getMarkets: vi.fn(),
  lastMarketsView: vi.fn((): unknown => null),
}));
vi.mock("@/features/markets/server", () => markets);
const next = vi.hoisted(() => ({ after: vi.fn() }));
vi.mock("next/server", () => next);

const view = toMarketsView(snapshot());

describe("portfolioMarkets", () => {
  beforeEach(() => {
    markets.getMarkets.mockReset();
    markets.lastMarketsView.mockReset().mockReturnValue(null);
    next.after.mockReset();
  });

  it("prices from the snapshot already in memory and refreshes afterwards", async () => {
    markets.getMarkets.mockReturnValue(new Promise(() => {}));
    markets.lastMarketsView.mockReturnValue({ view, readAt: 0 });
    const { portfolioMarkets } = await import("./markets-view");
    await expect(portfolioMarkets()).resolves.toBe(view);
    expect(markets.getMarkets).not.toHaveBeenCalled();
    expect(next.after).toHaveBeenCalledOnce();
    void next.after.mock.calls[0]![0]();
    expect(markets.getMarkets).toHaveBeenCalledOnce();
  });

  it("returns no prices yet when this process has no snapshot, and loads the catalog afterwards", async () => {
    markets.getMarkets.mockReturnValue(new Promise(() => {}));
    const { portfolioMarkets } = await import("./markets-view");
    await expect(portfolioMarkets()).resolves.toBeNull();
    expect(markets.getMarkets).not.toHaveBeenCalled();
    expect(next.after).toHaveBeenCalledOnce();
    void next.after.mock.calls[0]![0]();
    expect(markets.getMarkets).toHaveBeenCalledOnce();
  });
});
