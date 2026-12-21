import { expect, test } from "@playwright/test";

/** No page scrolls sideways, and no card's content is wider than the card, on any screen. */
const PAGES = [
  "/",
  "/markets",
  "/stock/NVDAx",
  "/baskets",
  "/basket/sol-core",
  "/basket/new",
  "/portfolio",
  "/get-started",
];

for (const width of [320, 375, 768, 1440])
  test(`boxes fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route(/^https:\/\/(dexscreener\.com|www\.gmgn\.cc)\//, (r) =>
      r.abort(),
    );
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const { scrolled, cards } = await page.evaluate(() => {
        window.scrollTo(500, 0);
        return {
          scrolled: window.scrollX,
          cards: [...document.querySelectorAll('[data-slot="section"]')]
            .filter((card) => card.scrollWidth > card.clientWidth + 1)
            .map((card) => card.textContent?.slice(0, 40)),
        };
      });
      expect(scrolled, path).toBe(0);
      expect(cards, path).toEqual([]);
    }
  });
