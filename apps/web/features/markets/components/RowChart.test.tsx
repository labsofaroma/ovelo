// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { marketRow } from "../../marketing/test-fixtures";
import { RowChart } from "./RowChart";

vi.mock("lightweight-charts", () => ({
  createChart: () => ({
    addSeries: () => ({ applyOptions: vi.fn(), setData: vi.fn() }),
    timeScale: () => ({ fitContent: vi.fn() }),
    remove: vi.fn(),
  }),
  AreaSeries: {},
  ColorType: { Solid: "solid" },
}));

const row = marketRow();
const candles = Array.from({ length: 4 }, (_, i) => ({
  t: Date.parse("2026-12-21T12:00:00Z") - (3 - i) * 900_000,
  c: { raw: String((140 + i) * 1_000_000), decimals: 6 },
}));
let scroll: (isIntersecting: boolean) => void;

beforeEach(() => {
  // The row and the chart in it each watch the viewport.
  const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
  scroll = (isIntersecting) =>
    act(() => observers.forEach((notify) => notify([{ isIntersecting }])));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
        observers.push(notify);
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ candles })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const dwell = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 300)));

describe("RowChart", () => {
  it("draws TradingView only while the row is on screen", async () => {
    render(<RowChart row={row} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    scroll(true);
    await dwell();
    expect(fetch).toHaveBeenCalledWith(
      `/api/v1/charts?mint=${encodeURIComponent(row.mint)}&range=1d`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(
      await screen.findByRole("img", {
        name: `${row.symbol} 24h price, TradingView`,
      }),
    ).toBeTruthy();
    expect(document.querySelector("iframe")).toBeNull();
    scroll(false);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("requests nothing for a row that is scrolled past", async () => {
    render(<RowChart row={row} />);
    scroll(true);
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    scroll(false);
    await dwell();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("draws a row that is already on screen when the observer stays quiet", async () => {
    const rect = {
      x: 0,
      y: 40,
      top: 40,
      bottom: 96,
      left: 0,
      right: 160,
      width: 160,
      height: 56,
      toJSON() {
        return {};
      },
    };
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue({
      length: 1,
      item: () => rect,
      0: rect,
      [Symbol.iterator]: function* () {
        yield rect;
      },
    } as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      rect,
    );
    render(<RowChart row={row} />);
    await dwell();
    expect(
      await screen.findByRole("img", {
        name: `${row.symbol} 24h price, TradingView`,
      }),
    ).toBeTruthy();
  });
});
