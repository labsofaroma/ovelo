// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { marketRow } from "../../marketing/test-fixtures";
import { TokenChart } from "./TokenChart";

vi.mock("lightweight-charts", () => ({
  createChart: () => ({
    addSeries: () => ({ applyOptions: vi.fn(), setData: vi.fn() }),
    timeScale: () => ({ fitContent: vi.fn() }),
    remove: vi.fn(),
  }),
  AreaSeries: {},
  ColorType: { Solid: "solid" },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = marketRow();
const candles = Array.from({ length: 4 }, (_, i) => ({
  t: Date.parse("2026-12-21T12:00:00Z") - (3 - i) * 900_000,
  c: { raw: String((140 + i) * 1_000_000), decimals: 6 },
}));

describe("TokenChart", () => {
  it("draws the Jupiter closes with TradingView and frames no provider", () => {
    render(<TokenChart row={row} candles={candles} />);
    expect(
      screen.getByRole("figure", {
        name: `${row.symbol} 1D price, TradingView`,
      }),
    ).toBeTruthy();
    expect(document.querySelector("iframe")).toBeNull();
    expect(
      screen.getByRole("link", { name: "TradingView" }).getAttribute("href"),
    ).toBe("https://www.tradingview.com/");
    expect(
      screen.getByText(/15-minute closes and last price: Jupiter/),
    ).toBeTruthy();
  });

  it("asks the server for another range", async () => {
    const fetcher = vi.fn(async () => Response.json({ candles }));
    vi.stubGlobal("fetch", fetcher);
    render(<TokenChart row={row} candles={candles} />);
    await userEvent.click(screen.getByRole("button", { name: "1W" }));
    expect(fetcher).toHaveBeenCalledWith(
      `/api/v1/charts?mint=${encodeURIComponent(row.mint)}&range=1w`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(
      await screen.findByRole("figure", {
        name: `${row.symbol} 1W price, TradingView`,
      }),
    ).toBeTruthy();
  });

  it("says so when a range has no closes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ candles: [] })),
    );
    render(<TokenChart row={row} candles={candles} />);
    await userEvent.click(screen.getByRole("button", { name: "1M" }));
    expect(await screen.findByRole("status")).toHaveProperty(
      "textContent",
      `No 1M chart for ${row.symbol}.`,
    );
  });
});
