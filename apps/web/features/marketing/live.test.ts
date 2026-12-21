import { describe, expect, it } from "vitest";
import { basketChange, landingMarketSchema, shareGap } from "./live";
import { AAPL, landingMarket, marketRow, NVDA } from "./test-fixtures";

describe("toLandingMarket", () => {
  it("ranks by observed volume and leaves out baskets with a missing member", () => {
    const market = landingMarketSchema.parse(landingMarket());
    expect(market.board).toEqual([NVDA, AAPL]);
    expect(market.baskets.map((b) => b.id)).toEqual(["two-tech"]);
  });
});

describe("basketChange", () => {
  const market = landingMarket();
  const basket = market.baskets[0]!;
  it("weighs the observed changes", () => {
    const rows = new Map(market.rows.map((row) => [row.mint, row]));
    // 75% of +1% and 25% of -2%.
    expect(basketChange(basket, rows)).toEqual({ raw: "2500", decimals: 4 });
  });
  it("is unknown when one member's change is", () => {
    const rows = new Map(
      market.rows.map((row) => [row.mint, { ...row, change24h: null }]),
    );
    expect(basketChange(basket, rows)).toBeNull();
  });
});

describe("shareGap", () => {
  it("is the token's premium over the share, in percent", () => {
    expect(shareGap(marketRow())).toEqual({ raw: "7142", decimals: 4 });
    expect(shareGap(marketRow({ reference: null }))).toBeNull();
    expect(shareGap(marketRow({ price: null }))).toBeNull();
  });
});
