// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../shared/routes";
import { privacyDocument } from "../content/privacy";
import { termsDocument } from "../content/terms";
import { useLive } from "../../live/store";
import type { LandingCharts, LandingMarket } from "../live";
import { landingCharts, landingMarket } from "../test-fixtures";
import { recordTrail, useTrail } from "../trail";
import { Landing } from "./Landing";
import { PRODUCT_HUNT_REVIEW_URL } from "./ProductHuntBadge";

// The header search opens results through the app router, which a unit test does not mount.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("lightweight-charts", () => ({
  createChart: () => ({
    addSeries: () => ({ setData: vi.fn() }),
    timeScale: () => ({ fitContent: vi.fn() }),
    remove: vi.fn(),
  }),
  AreaSeries: {},
  ColorType: { Solid: "solid" },
}));

afterEach(() => {
  cleanup();
  useLive.setState(useLive.getInitialState(), true);
  useTrail.setState(useTrail.getInitialState(), true);
});

const renderLanding = (
  market: LandingMarket | null = landingMarket(),
  charts: LandingCharts = landingCharts(),
) =>
  act(async () => {
    render(
      <Landing
        market={Promise.resolve(market)}
        charts={Promise.resolve(charts)}
        research={Promise.resolve(null)}
      />,
    );
  });

/** Internal routes plus the landing's own in-page anchor ("How it works"). */
const internal = new Set<string>([
  ...Object.values(routes).filter((r) => typeof r === "string"),
  "#how-it-works",
]);

describe("Landing links and button texts", () => {
  it("does not say spot trading is still coming (it is live since M9)", async () => {
    await renderLanding();
    expect(document.body.textContent).not.toMatch(/Coming to this preview/);
  });

  it("offers only real mainnet actions, with internal, named links", async () => {
    await renderLanding();
    const links = within(screen.getByRole("main")).getAllByRole("link");
    const texts = links.map((a) => a.textContent?.trim() ?? "");
    expect(texts).toContain("Explore markets");
    expect(document.body.textContent).not.toMatch(/\bpaper\b|practi[cs]e/i);
    expect(texts).toContain("Launch app");
    expect(texts).not.toContain("Open markets");
    for (const link of links) {
      const name =
        link.textContent?.trim() ||
        link.querySelector("img")?.getAttribute("alt");
      expect(name).toBeTruthy();
      const href = link.getAttribute("href") ?? "";
      expect(
        internal.has(href) ||
          href === "https://www.tradingview.com/" ||
          href === PRODUCT_HUNT_REVIEW_URL ||
          /^\/(stock|basket)\/[\w-]+$/.test(href),
        href,
      ).toBe(true);
    }
  });
});

describe("Landing Product Hunt badge", () => {
  it("opens the review page in a new tab", async () => {
    await renderLanding();
    const badge = screen.getByRole("link", {
      name: /Leave a review on Product Hunt/,
    });
    expect(badge.getAttribute("href")).toBe(PRODUCT_HUNT_REVIEW_URL);
    expect(badge.getAttribute("target")).toBe("_blank");
    expect(badge.getAttribute("rel")).toContain("noopener");
  });
});

describe("Landing market figures", () => {
  it("shows observed figures and a chart, and none of the old samples", async () => {
    await renderLanding();
    expect(screen.getAllByText("$141.00").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("img", { name: "NVDAx 24h price, TradingView" })
        .length,
    ).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/illustrative|sample/i);
  });

  it("follows the live stream and lists what changed", async () => {
    await renderLanding();
    const row = landingMarket().rows[0]!;
    act(() =>
      useLive.getState().apply({
        at: "2026-12-21T12:01:00.000Z",
        pulse: null,
        listings: [],
        patches: [
          {
            ...row,
            price: { raw: "142500000", decimals: 6 },
            priceObservedAt: "2026-12-21T12:01:00.000Z",
          },
        ],
      }),
    );
    expect(screen.getAllByText("$142.50").length).toBeGreaterThan(0);
    expect(useTrail.getState().moves).toHaveLength(1);
  });

  it("says market data is unavailable and prints no dollar figure without it", async () => {
    await renderLanding(null);
    const main = screen.getByRole("main");
    expect(
      within(main).getAllByText(/Market data is unavailable right now/).length,
    ).toBeGreaterThan(0);
    expect(main.textContent).not.toMatch(/\$\d/);
  });

  it("does not record an older observation or an unchanged price", () => {
    const rows = landingMarket().rows;
    const stop = recordTrail(rows);
    const send = (raw: string, at: string) =>
      useLive.getState().apply({
        at,
        pulse: null,
        listings: [],
        patches: [
          { ...rows[0]!, price: { raw, decimals: 6 }, priceObservedAt: at },
        ],
      });
    send("150000000", "2026-12-21T11:00:00.000Z");
    expect(useTrail.getState().moves).toHaveLength(0);
    stop();
  });
});

describe("Landing footer", () => {
  const footer = async () => {
    await renderLanding();
    return within(screen.getByRole("contentinfo"));
  };

  it("links only to our own pages, llms.txt and published destinations", async () => {
    const anchors = new Set(
      [
        ...termsDocument.sections.map((s) => "id" in s && `/terms#${s.id}`),
        ...privacyDocument.sections.map((s) => "id" in s && `/privacy#${s.id}`),
      ].filter(Boolean),
    );
    const published = [
      "https://github.com/labsofaroma/ovelo",
      "https://x.com/ovelofun",
      "https://t.me/ovelofun",
      "https://discord.gg/XsC6dzZ8EC",
      "https://www.youtube.com/watch?v=38mGVvZKGE0",
      "https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump",
      "https://dexscreener.com/solana/2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V",
    ];
    for (const link of (await footer()).getAllByRole("link")) {
      const href = link.getAttribute("href") ?? "";
      expect(
        internal.has(href) ||
          anchors.has(href) ||
          href === "/llms.txt" ||
          href === "/litepaper.pdf" ||
          href === "/pitch-deck.pdf" ||
          href === "/brand-kit.zip" ||
          published.some((url) => href === url || href.startsWith(`${url}#`)),
        href,
      ).toBe(true);
    }
  });

  it("publishes the live channels and marks the rest as Soon", async () => {
    const view = await footer();
    expect(view.getByRole("link", { name: "X" }).getAttribute("href")).toBe(
      "https://x.com/ovelofun",
    );
    expect(
      view.getByRole("link", { name: "Telegram" }).getAttribute("href"),
    ).toBe("https://t.me/ovelofun");
    expect(
      view.getByRole("link", { name: "Discord" }).getAttribute("href"),
    ).toBe("https://discord.gg/XsC6dzZ8EC");
    expect(
      view.getByRole("link", { name: "Demo video" }).getAttribute("href"),
    ).toBe("https://www.youtube.com/watch?v=38mGVvZKGE0");
    expect(
      view.getByRole("link", { name: "Litepaper" }).getAttribute("href"),
    ).toBe("/litepaper.pdf");
    expect(
      view.getByRole("link", { name: "Pitch deck" }).getAttribute("href"),
    ).toBe("/pitch-deck.pdf");
    expect(
      view.getByRole("link", { name: "Brand kit" }).getAttribute("href"),
    ).toBe("/brand-kit.zip");
    for (const name of ["LinkedIn", "Stake"])
      expect(view.queryByRole("link", { name })).toBeNull();
    for (const name of ["Buy $OVELOSFUN", "Buy on Pump.fun"])
      expect(view.getByRole("link", { name }).getAttribute("href")).toBe(
        "https://pump.fun/coin/GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump",
      );
    for (const name of ["Chart", "DexScreener"])
      expect(view.getByRole("link", { name }).getAttribute("href")).toBe(
        "https://dexscreener.com/solana/2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V",
      );
    expect(view.getByText(/\$OVELOSFUN CA/).textContent).toBe(
      "$OVELOSFUN CA: GEyk6ShYDGV75A67rFtKzR6oofHv4ZPdmHKtwZHfpump",
    );
    expect(view.getByText(/^Pair:/).textContent).toBe(
      "Pair: 2x2zphRTvvFr9UmFFuBx6dxwPeLkqV41K2ompyxn4C4V",
    );
    expect(view.getByText("LinkedIn").textContent).toBe("LinkedIn Soon");
    expect(view.getByText("Litepaper").textContent).toBe("Litepaper");
    expect(view.getByText("Pitch deck").textContent).toBe("Pitch deck");
    expect(view.getByText("Brand kit").textContent).toBe("Brand kit");
    expect(
      view.getByRole("link", { name: "Ambassadors" }).getAttribute("href"),
    ).toBe("/ambassadors");
    expect(view.queryByRole("link", { name: "Team" })).toBeNull();
    expect(view.getByRole("button", { name: "Privacy choices" })).toBeTruthy();
  });
});
