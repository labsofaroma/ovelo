// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toMarketsView } from "../markets/normalize";
import { iso, mint, NOW, snapshot } from "../test/fixtures";
import { LiveFeed } from "./components/LiveFeed";
import { LiveChange, LiveCompact, LivePrice } from "./components/LiveFigures";
import { LiveStatus } from "./components/LiveStatus";
import { liveUrl } from "./connection";
import { liveQuerySchema, type LivePatch } from "./schema";
import { toPatch } from "./server/observations";
import { deliver, useLive } from "./store";

const row = toMarketsView(snapshot()).rows[0]!;
const patch = (raw: string, at = iso(1_000)): LivePatch => ({
  ...toPatch(row),
  price: { raw, decimals: 6 },
  priceObservedAt: at,
});
const push = (patches: LivePatch[], at: string | null = iso(1_000)) =>
  act(() =>
    useLive.getState().apply({ at, patches, pulse: null, listings: [] }),
  );

class FakeSource {
  static CLOSED = 2;
  static all: FakeSource[] = [];
  readyState = 1;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {
    FakeSource.all.push(this);
  }
  close() {
    this.readyState = 2;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubGlobal("EventSource", FakeSource);
  FakeSource.all = [];
});
afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  useLive.setState(useLive.getInitialState());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("live figures", () => {
  it("shows the server's price, then each newer one with its direction", () => {
    const { container } = render(<LivePrice row={row} empty="none" />);
    expect(container.textContent).toBe("$101.25");
    expect(container.querySelector("[data-tick]")).toBeNull();
    push([patch("101500000")]);
    expect(container.textContent).toBe("$101.50");
    expect(container.querySelector('[data-tick="up"]')).toBeTruthy();
    push([patch("101400000")]);
    expect(container.querySelector('[data-tick="down"]')).toBeTruthy();
  });

  it("restarts the tint of a second rise without replacing the figure's element", () => {
    const { container } = render(<LivePrice row={row} empty="none" />);
    const figure = container.querySelector("span")!;
    push([patch("101500000")]);
    const first = figure.className;
    push([patch("101600000")]);
    expect(container.querySelector('[data-tick="up"]')).toBe(figure);
    expect(figure.textContent).toBe("$101.60");
    expect(figure.className).not.toBe(first);
  });

  it("never replaces a newer server price with an older event", () => {
    const { container } = render(<LivePrice row={row} empty="none" />);
    push([patch("1000000", iso(-1_000))]);
    expect(container.textContent).toBe("$101.25");
  });

  it("states a missing figure instead of a zero", () => {
    const bare = { ...row, price: null, volume24h: null, change24h: null };
    const { container } = render(
      <>
        <LivePrice row={bare} empty="No token price" />
        <LiveCompact row={bare} field="volume24h" />
        <LiveChange row={bare} />
      </>,
    );
    expect(container.textContent).toContain("No token priceNot observed");
    expect(container.textContent).toContain("Change unavailable");
  });

  it("counts the age of the last answer and says when the feed stopped", () => {
    render(<LiveStatus />);
    expect(screen.queryByText("Live")).toBeNull();
    push([]);
    act(() => void vi.advanceTimersByTime(3_000));
    expect(screen.getByText(/checked 3s ago/)).toBeTruthy();
    // A repeated event is not a new answer.
    push([]);
    act(() => void vi.advanceTimersByTime(28_000));
    expect(screen.getByText("Paused")).toBeTruthy();
  });
});

describe("a large event", () => {
  const many = (raw: string) =>
    Array.from({ length: 25 }, (_, i) => ({
      ...patch(raw),
      mint: mint(i + 1),
    }));
  const event = (raw: string) => ({
    at: iso(1_000),
    patches: many(raw),
    pulse: null,
    listings: [],
  });

  it("is applied a few rows at a time until every row has it", () => {
    act(() => deliver(event("1000000")));
    expect(Object.keys(useLive.getState().patches)).toHaveLength(0);
    act(() => vi.advanceTimersToNextTimer());
    expect(Object.keys(useLive.getState().patches)).toHaveLength(10);
    act(() => void vi.advanceTimersByTime(10));
    expect(Object.keys(useLive.getState().patches)).toHaveLength(25);
    expect(useLive.getState().at).toBe(iso(1_000));
  });

  it("never lets a waiting figure overwrite a newer event", () => {
    act(() => {
      deliver(event("1000000"));
      deliver(event("2000000"));
    });
    act(() => void vi.advanceTimersByTime(10));
    for (const { price } of Object.values(useLive.getState().patches))
      expect(price?.raw).toBe("2000000");
  });
});

describe("live connection", () => {
  const settle = () => act(() => void vi.advanceTimersByTime(1));

  it("opens one stream for every follower and closes it with the last", () => {
    const { unmount } = render(
      <>
        <LiveFeed pulse />
        <LiveFeed mints={[mint(2)]} />
        <LiveFeed mints={[mint(1), mint(2)]} />
      </>,
    );
    settle();
    expect(FakeSource.all).toHaveLength(1);
    expect(FakeSource.all[0]!.url).toBe(
      `/api/v1/markets/live?mints=${mint(1)},${mint(2)}&pulse=1`,
    );
    unmount();
    settle();
    expect(FakeSource.all[0]!.readyState).toBe(2);
  });

  it("applies events, skips malformed ones and reopens after an HTTP error", () => {
    render(<LiveFeed mints={[row.mint]} />);
    settle();
    const source = FakeSource.all[0]!;
    act(() => {
      source.onmessage?.({ data: "{" });
      source.onmessage?.({
        data: JSON.stringify({
          at: iso(),
          patches: [patch("5000000")],
          pulse: null,
          listings: [],
        }),
      });
    });
    expect(useLive.getState().patches[row.mint]?.price?.raw).toBe("5000000");
    source.readyState = 2;
    act(() => source.onerror?.());
    act(() => void vi.advanceTimersByTime(5_000));
    expect(FakeSource.all).toHaveLength(2);
  });

  it("closes while the tab is hidden", () => {
    render(<LiveFeed pulse />);
    settle();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(FakeSource.all[0]!.readyState).toBe(2);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(FakeSource.all).toHaveLength(2);
    hidden.mockRestore();
  });
});

describe("live query", () => {
  it("accepts what the client builds and refuses anything else", () => {
    expect(liveUrl([])).toBeNull();
    const query = { mints: `${mint(1)},${mint(1)}`, pulse: "1" };
    expect(liveQuerySchema.parse(query)).toEqual({
      mints: [mint(1)],
      pulse: true,
    });
    for (const bad of [
      {},
      { mints: "not-a-mint" },
      { pulse: "yes" },
      { mints: Array.from({ length: 61 }, (_, i) => mint(i + 1)).join(",") },
    ])
      expect(liveQuerySchema.safeParse(bad).success).toBe(false);
  });
});
