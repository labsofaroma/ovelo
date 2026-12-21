// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { asset, mint, snapshot } from "../../test/fixtures";
import { toMarketsView } from "../normalize";
import { TICKER_SIZE, tickerRows } from "../ticker";
import { MarketTickerView } from "./MarketTicker";

afterEach(cleanup);

describe("MarketTicker", () => {
  it("shows pair, market cap and signed 24h change, linked once for assistive tech", () => {
    render(<MarketTickerView view={toMarketsView(snapshot())} />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/stock/TESTx",
      "/stock/DOWNx",
    ]);
    expect(links[0]?.textContent).toContain("TESTx /USDC");
    expect(links[0]?.textContent).toContain("MC $1.00M");
    expect(links[0]?.textContent).toContain("+1.50%");
    expect(links[1]?.textContent).toContain("−3.25%");
    expect(
      within(screen.getByRole("list")).getByText(/Jupiter Tokens V2 · As of /),
    ).toBeTruthy();
  });

  it("keeps the repeated copy out of the tab order", () => {
    const { container } = render(
      <MarketTickerView view={toMarketsView(snapshot())} />,
    );
    const copies = container.querySelectorAll('div[aria-hidden="true"] a');
    expect(copies).toHaveLength(2);
    for (const link of copies) expect(link.getAttribute("tabindex")).toBe("-1");
  });

  it("can be paused and resumed", async () => {
    render(<MarketTickerView view={toMarketsView(snapshot())} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Pause price line" }));
    await user.click(screen.getByRole("button", { name: "Play price line" }));
    expect(
      screen.getByRole("button", { name: "Pause price line" }),
    ).toBeTruthy();
  });

  it("renders nothing when no listing has every figure", () => {
    const view = toMarketsView(
      snapshot({ assets: [asset({ marketCapUsd: null }), asset()] }),
    );
    const { container } = render(
      <MarketTickerView view={{ ...view, rows: view.rows.slice(0, 1) }} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("leaves out halted listings and keeps only the most traded", () => {
    const assets = Array.from({ length: TICKER_SIZE + 5 }, (_, i) =>
      asset({
        mint: mint(i + 1),
        symbol: `T${i}x`,
        volume24hUsd: i,
        tradingHalted: i === TICKER_SIZE + 4,
      }),
    );
    const rows = tickerRows(toMarketsView(snapshot({ assets })).rows);
    expect(rows).toHaveLength(TICKER_SIZE);
    expect(rows[0]?.symbol).toBe(`T${TICKER_SIZE + 3}x`);
  });
});
