import { expect, test, type Page } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectPageBasics,
  THEMES,
  useTheme,
} from "./helpers";

/** Real symbols and basket ids come from the live catalog, never hard-coded. */
async function firstHref(
  page: Page,
  path: string,
  prefix: string,
): Promise<string> {
  await page.goto(path);
  const href = await page
    .locator(`main a[href^="${prefix}"]`)
    .first()
    .getAttribute("href");
  expect(href, `no ${prefix} link on ${path}`).toBeTruthy();
  return href!;
}

let stockPath = "";
let basketPath = "";

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  stockPath = await firstHref(page, "/markets?priced=1", "/stock/");
  basketPath = await firstHref(page, "/baskets", "/basket/");
  await page.close();
});

const PAGES = [
  { name: "landing", path: () => "/" },
  { name: "markets", path: () => "/markets" },
  {
    name: "markets (filtered)",
    path: () => "/markets?issuer=xstocks&sort=change",
  },
  { name: "stock", path: () => stockPath },
  { name: "baskets", path: () => "/baskets" },
  { name: "basket", path: () => basketPath },
  { name: "watchlist", path: () => "/watchlist" },
  { name: "privacy", path: () => "/privacy" },
  { name: "terms", path: () => "/terms" },
];

for (const theme of THEMES) {
  for (const entry of PAGES) {
    test(`${entry.name} loads with zero axe violations (${theme})`, async ({
      page,
    }) => {
      await useTheme(page, theme);
      const response = await page.goto(entry.path());
      expect(response?.status()).toBe(200);
      await expectPageBasics(page, theme);
      // Wait for lazy islands (chart) so they are audited too.
      await page.waitForLoadState("networkidle");
      await expectNoAxeViolations(page);
    });
  }
}

test("a visitor whose browser saved the old light theme still gets dark", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() =>
    window.localStorage.setItem("ovelo-theme", "light"),
  );
  await page.goto("/privacy");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("every price on markets carries a source and a time", async ({ page }) => {
  await page.goto("/markets?priced=1");
  await expect(
    page.getByText(/^As of \d{1,2} \w+ \d{4}, \d{2}:\d{2} UTC$/).first(),
  ).toBeVisible();
  await expect(page.locator("caption")).toContainText(
    /Snapshot \d{1,2} \w+ \d{4}/,
  );
  // Asset, chart, price.
  const firstPriceCell = page.locator("tbody tr").first().locator("td").nth(2);
  await expect(firstPriceCell).toContainText(/Jupiter|issuer|No token price/);
});

test("stock page: a labelled trade ticket, and no quote without a confirmed location (M4, M9)", async ({
  page,
}) => {
  await page.goto(stockPath);
  await expect(page.getByText("Mainnet · spot purchase").first()).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  // M9 compliance gate: this server trusts no proxy, so the location is unknown and mainnet
  // purchases are honestly turned off (fail closed): no quote button, nothing quoted.
  await expect(
    page.getByText(/Your location could not be confirmed/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Get quote" })).toHaveCount(0);
  await expect(page.getByText(/minimum received/i)).toHaveCount(0);
});

test("stale state appears when the observation ages (forced via the browser clock)", async ({
  page,
}) => {
  await page.clock.install({ time: Date.now() + 2 * 60 * 60_000 });
  await page.goto("/markets");
  await expect(page.locator('[data-freshness="stale"]').first()).toHaveText(
    "Stale",
  );
});

test("watchlist: star on markets, row appears on the watchlist page", async ({
  page,
}) => {
  await page.goto("/markets?priced=1");
  const star = page
    .locator("tbody tr")
    .first()
    .getByRole("button", { name: /^Watch / });
  await expect(star).toBeEnabled();
  const name = (await star.getAttribute("aria-label"))!.replace("Watch ", "");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await page.goto("/watchlist");
  await expect(page).toHaveURL(/\?m=/);
  await expect(page.locator("tbody")).toContainText(name);
});

test("unknown stock is a 404 with a helpful page", async ({ page }) => {
  await useTheme(page, "dark");
  const response = await page.goto("/stock/NOTAREALSYMBOLx");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Stock not found" }),
  ).toBeVisible();
  await expectNoAxeViolations(page);
});

test("unknown basket is a 404 with a helpful page", async ({ page }) => {
  await useTheme(page, "dark");
  const response = await page.goto("/basket/not-a-basket");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Basket not found" }),
  ).toBeVisible();
  await expectNoAxeViolations(page);
});

test("OG image and sitemap entries exist", async ({ request }) => {
  const og = await request.get("/og.png");
  expect(og.status()).toBe(200);
  expect(og.headers()["content-type"]).toContain("image/png");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/markets");
});
