import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { useTheme } from "./helpers";

/** The navbar search and the guided tour, on a desktop and a phone screen. */
const SCREENS = [
  { name: "desktop", viewport: { width: 1440, height: 900 } },
  { name: "phone", viewport: { width: 375, height: 667 } },
] as const;

/** Every header control is inside the screen, and the header and its results pass axe. */
async function expectHeaderFits(page: Page, width: number) {
  const boxes = await page
    .locator("header")
    .first()
    .locator("a:visible, button:visible, input:visible, summary:visible")
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const { left, right } = node.getBoundingClientRect();
        return { left, right };
      }),
    );
  expect(boxes.length).toBeGreaterThanOrEqual(2);
  for (const { left, right } of boxes) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
  }
}

async function expectAccessible(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`),
  ).toEqual([]);
}

// A fresh build has no market snapshot yet: the first one reads every issuer catalog.
test.beforeAll(async ({ request }) => {
  const response = await request.get("/api/v1/markets/search?q=NVDA", {
    timeout: 80_000,
  });
  expect(response.ok()).toBe(true);
});

test.beforeEach(async ({ page }) => {
  await useTheme(page, "dark");
  // The live token charts stream forever; the tour only needs their frame.
  await page.route(/^https:\/\/(dexscreener\.com|www\.gmgn\.cc)\//, (r) =>
    r.abort(),
  );
});

for (const { name, viewport } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport });

    for (const path of ["/markets", "/"])
      test(`search on ${path} opens a listing`, async ({ page }) => {
        await page.goto(path);
        await expectHeaderFits(page, viewport.width);
        const search = page.getByRole("combobox", { name: /Search tokens/ });
        await search.click();
        const options = page.getByRole("listbox").getByRole("option");
        await expect(options.first()).toBeVisible();
        const link = options.first().locator("span.truncate").first();
        const text = (await link.textContent())!;
        await search.fill(text);
        await expect(page.getByText(/found|matches/).first()).toBeVisible();
        await expect(options.first()).toContainText(text);
        await expectAccessible(page, "header");
        await page.screenshot({
          path: test.info().outputPath("search.png"),
        });
        await options.first().click();
        await page.waitForURL(/\/stock\//);
        await expect(page.locator("h1")).toBeVisible();
      });

    test("the landing's Guide link runs the whole tour", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: "Guide" }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(page).toHaveURL(/\/markets$/);
      const total = Number(
        (await dialog.getByText(/^Step 1 of/).textContent())!.split(" ").pop(),
      );
      expect(total).toBe(11);
      for (let step = 1; step <= total; step++) {
        await expect(
          dialog.getByText(`Step ${step} of ${total}`),
        ).toBeVisible();
        if (step > 1)
          await expect(dialog.locator("[data-tour-spotlight]")).toBeVisible();
        // Let the page settle under the tour before looking at it.
        await page.waitForTimeout(1_500);
        await page.screenshot({
          path: test.info().outputPath(`tour-${step}.png`),
        });
        const next = dialog.getByRole("button", { name: /Next|Finish/ });
        await expect(next).toBeInViewport({ ratio: 1 });
        if (step === 2) await expectAccessible(page, "dialog");
        await next.click();
      }
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/get-started$/);
    });

    test("Escape leaves the tour and focus returns to Guide", async ({
      page,
    }) => {
      await page.goto("/markets");
      // The bar stays in reach however far the page is scrolled.
      await page.evaluate(() => window.scrollTo(0, 2_000));
      const guide = page.getByRole("button", { name: /^Guide/ });
      await expect(guide).toBeInViewport({ ratio: 1 });
      await guide.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(guide).toBeFocused();
    });
  });
}
