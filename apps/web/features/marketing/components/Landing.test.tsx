// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../shared/routes";
import { privacyDocument } from "../content/privacy";
import { termsDocument } from "../content/terms";
import { useLive } from "../../live/store";
import type { LandingMarket } from "../live";
import { landingMarket, NVDA } from "../test-fixtures";
import { recordTrail, useTrail } from "../trail";
import { Landing } from "./Landing";

// The header search opens results through the app router, which a unit test does not mount.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  useLive.setState(useLive.getInitialState(), true);
  useTrail.setState(useTrail.getInitialState(), true);
});

const renderLanding = (market: LandingMarket | null = landingMarket()) =>
  act(async () => {
    render(
      <Landing
        market={Promise.resolve(market)}
        charts={Promise.resolve({
          [NVDA]: Array.from({ length: 10 }, (_, i) => ({
            t: Date.parse("2026-12-21T10:00:00Z") + i * 900_000,
            c: { raw: String(140_000_000 + i * 100_000), decimals: 6 },
          })),
        })}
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
      expect(link.textContent?.trim()).not.toBe("");
      const href = link.getAttribute("href") ?? "";
      expect(
        internal.has(href) || /^\/(stock|basket)\/[\w-]+$/.test(href),
        href,
      ).toBe(true);
    }
  });
});

describe("Landing market figures", () => {
  it("shows observed figures and a chart, and none of the old samples", async () => {
    await renderLanding();
    expect(screen.getAllByText("$141.00").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", {
        name: "NVDAx token price over the last 24 hours",
      }),
    ).toBeTruthy();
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

  it("links only to our own pages, llms.txt and the public repository", async () => {
    const anchors = new Set(
      [
        ...termsDocument.sections.map((s) => "id" in s && `/terms#${s.id}`),
        ...privacyDocument.sections.map((s) => "id" in s && `/privacy#${s.id}`),
      ].filter(Boolean),
    );
    for (const link of (await footer()).getAllByRole("link")) {
      const href = link.getAttribute("href") ?? "";
      expect(
        internal.has(href) ||
          anchors.has(href) ||
          href === "/llms.txt" ||
          href.startsWith("https://github.com/labsofaroma/ovelo"),
        href,
      ).toBe(true);
    }
  });

  it("marks channels without a published address as Soon, not as links", async () => {
    const view = await footer();
    for (const name of [
      "X",
      "Telegram",
      "Discord",
      "LinkedIn",
      "Stake",
      "Buy $OVELO",
      "Buy on Pump.fun",
      "DexScreener",
    ])
      expect(view.queryByRole("link", { name })).toBeNull();
    expect(view.getByText(/\$OVELO CA/).textContent).toMatch(/not launched/);
    expect(view.getAllByText("Telegram")[0]!.textContent).toBe("Telegram Soon");
    expect(view.getByRole("button", { name: "Privacy choices" })).toBeTruthy();
  });
});
