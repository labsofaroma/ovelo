import { describe, expect, it, vi } from "vitest";
import { toMarketsView } from "../markets/normalize";
import { asset, mint, snapshot } from "../test/fixtures";
import { searchResponseSchema } from "./schema";
import { searchRows } from "./search";

const view = toMarketsView(
  snapshot({
    assets: [
      asset({
        mint: mint(1),
        symbol: "AAPLx",
        name: "Apple xStock",
        underlyingSymbol: "AAPL",
        volume24hUsd: 100,
      }),
      asset({
        mint: mint(2),
        symbol: "APPx",
        name: "AppLovin",
        underlyingSymbol: "APP",
        volume24hUsd: 900,
      }),
      asset({
        mint: mint(3),
        symbol: "PINE",
        name: "Pineapple Energy",
        underlyingSymbol: "PINE",
        volume24hUsd: null,
      }),
      asset({
        mint: mint(4),
        symbol: "AAPLx",
        name: "Apple copy",
        underlyingSymbol: "AAPL",
        verified: false,
        volume24hUsd: 5_000,
      }),
    ],
  }),
);
const symbols = (q: string) =>
  searchRows(view.rows, q).hits.map((hit) => hit.name);

describe("searchRows", () => {
  it("puts an exact ticker first, a buyable listing before an unverified one", () => {
    expect(symbols("aapl")).toEqual(["Apple xStock", "Apple copy"]);
    expect(symbols("app")[0]).toBe("AppLovin");
    expect(symbols("apple")).toEqual([
      "Apple xStock",
      "Apple copy",
      "Pineapple Energy",
    ]);
  });

  it("links a second listing of the same symbol by mint, and says why it is not buyable", () => {
    const [first, second] = searchRows(view.rows, "AAPL").hits;
    expect(first).toMatchObject({ href: "/stock/AAPLx", notice: null });
    expect(second?.href).toBe(`/stock/${mint(4)}`);
    expect(second?.notice).toMatch(/not verified/i);
  });

  it("finds a full mint address exactly", () => {
    expect(searchRows(view.rows, mint(3)).hits).toHaveLength(1);
    expect(searchRows(view.rows, mint(9)).hits).toHaveLength(0);
  });

  it("without a query, lists only buyable rows with an observed volume", () => {
    const result = searchRows(view.rows, "");
    expect(result.kind).toBe("popular");
    expect(result.hits.map((hit) => hit.symbol)).toEqual(["APPx", "AAPLx"]);
  });

  it("limits the hits but counts every match", () => {
    const result = searchRows(view.rows, "a", 1);
    expect(result.hits).toHaveLength(1);
    expect(result.total).toBe(4);
  });
});

const markets = vi.hoisted(() => ({
  getMarkets: vi.fn(),
  lastMarketsView: vi.fn((): unknown => null),
}));
vi.mock("@/features/markets/server", () => markets);
const next = vi.hoisted(() => ({ after: vi.fn() }));
vi.mock("next/server", () => next);

describe("GET /api/v1/markets/search", () => {
  const get = async (q: string) => {
    const { GET } = await import("@/app/api/v1/markets/search/route");
    return GET(
      new Request(
        `http://localhost/api/v1/markets/search?q=${encodeURIComponent(q)}`,
      ),
    );
  };

  it("answers with the client's schema, and cuts an oversized query", async () => {
    markets.getMarkets.mockResolvedValue({ state: "ok", data: view });
    const response = await get("  apple ");
    expect(response.status).toBe(200);
    expect(searchResponseSchema.parse(await response.json()).total).toBe(3);
    expect((await get("x".repeat(5_000))).status).toBe(200);
  });

  it("is an error, not an empty result, when the catalog is unavailable", async () => {
    markets.getMarkets.mockResolvedValue({
      state: "unavailable",
      error: { code: "UPSTREAM_UNAVAILABLE", message: "x" },
    });
    const response = await get("apple");
    expect(response.status).toBeGreaterThanOrEqual(500);
    expect(await response.json()).toMatchObject({
      code: "UPSTREAM_UNAVAILABLE",
    });
  });

  it("never waits for a refresh: answers from memory and rereads once, afterwards", async () => {
    markets.getMarkets.mockReset().mockReturnValue(new Promise(() => {}));
    markets.lastMarketsView.mockReturnValue({ view, readAt: 0 });
    for (const q of ["apple", "app"]) expect((await get(q)).status).toBe(200);
    expect(markets.getMarkets).not.toHaveBeenCalled();
    expect(next.after).toHaveBeenCalledOnce();
    void next.after.mock.calls[0]![0]();
    expect(markets.getMarkets).toHaveBeenCalledOnce();
  });
});
