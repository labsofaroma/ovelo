import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { routes } from "../shared/routes";
import { placeCard, spotlight } from "./layout";
import { tourSteps } from "./steps";

const WEB = join(__dirname, "../..");

describe("tour steps", () => {
  it("visits every product page, and drops only the stock steps without a listing", () => {
    const paths = new Set(tourSteps("/stock/TESTx").map((step) => step.path));
    for (const path of [
      routes.markets,
      "/stock/TESTx",
      routes.baskets,
      routes.creators,
      routes.watchlist,
      routes.portfolio,
      routes.getStarted,
    ])
      expect(paths).toContain(path);
    const ids = tourSteps("/stock/TESTx").map((step) => step.id);
    expect(tourSteps(null).map((step) => step.id)).toEqual(
      ids.filter((id) => id !== "chart" && id !== "trade"),
    );
  });

  it("every data-tour target exists in the source", () => {
    for (const { target } of tourSteps("/stock/TESTx")) {
      const attribute = target?.match(/^\[(data-tour="[^"]+")\]$/)?.[1];
      if (!attribute) continue;
      const found = execFileSync(
        "grep",
        ["-rlF", "--include=*.tsx", attribute, "app", "features"],
        { cwd: WEB, encoding: "utf8" },
      );
      expect(found, attribute).not.toBe("");
    }
  });
});

describe("tour layout", () => {
  const card = { width: 350, height: 230 };
  it.each([
    ["phone", { width: 375, height: 667 }],
    ["small phone", { width: 320, height: 568 }],
    ["desktop", { width: 1440, height: 900 }],
  ])("keeps the card on a %s screen for any target", (_, viewport) => {
    const size = { ...card, width: Math.min(350, viewport.width - 24) };
    for (const top of [-200, 0, 90, 300, 560, 2_000])
      for (const height of [40, 300, 4_000]) {
        const lit = spotlight(
          { top, left: 16, width: viewport.width - 32, height },
          viewport,
        );
        const at = placeCard(lit, size, viewport);
        expect(at.top).toBeGreaterThanOrEqual(12);
        expect(at.left).toBeGreaterThanOrEqual(12);
        expect(at.top + size.height).toBeLessThanOrEqual(viewport.height);
        expect(at.left + size.width).toBeLessThanOrEqual(viewport.width);
      }
  });

  it("does not cover a tall target it scrolled into place", () => {
    const viewport = { width: 375, height: 667 };
    const lit = spotlight(
      { top: 84, left: 16, width: 343, height: 3_000 },
      viewport,
    )!;
    expect(placeCard(lit, card, viewport).top).toBeGreaterThanOrEqual(
      lit.top + lit.height,
    );
  });

  it("has no spotlight for a target that is off screen", () => {
    expect(
      spotlight(
        { top: 3_000, left: 0, width: 100, height: 100 },
        { width: 375, height: 667 },
      ),
    ).toBeNull();
  });
});
