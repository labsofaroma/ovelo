import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Ovelo is dark only (packages/ui/src/theme/init.ts). */
export type Theme = "dark";
export const THEMES: readonly Theme[] = ["dark"];

/** The app's theme, with reduced motion so moving content is still while it is audited. */
export async function useTheme(page: Page, theme: Theme): Promise<void> {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
}

/** The page's own title is in, and the streamed loading title is gone. */
export async function expectLoaded(page: Page): Promise<void> {
  await expect(page.locator("h1", { hasText: /^Loading/ })).toHaveCount(0);
  await expect(page.locator("h1")).toHaveCount(1);
}

/** WCAG 2.0/2.1/2.2 A + AA and best practice, on the whole page. No rule is disabled. */
export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
      "best-practice",
    ])
    .analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
}

/** One h1, one main landmark, and the theme actually applied. */
export async function expectPageBasics(
  page: Page,
  theme: Theme,
): Promise<void> {
  await expectLoaded(page);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

/**
 * Clicks Connect wallet until the click counts: the button is in the server's HTML, and a click
 * before React attaches to it does nothing. Ends when the wallet control shows its answer.
 */
export async function clickConnect(page: Page): Promise<void> {
  const connect = page.getByRole("button", { name: "Connect wallet" }).first();
  const answered = page
    .getByRole("button", { name: /Wallet connected$|^Wrong network/ })
    .first();
  await connect.waitFor();
  await expect(async () => {
    if (await connect.isVisible()) await connect.click({ timeout: 2_000 });
    await expect(answered).toBeVisible({ timeout: 2_000 });
  }).toPass();
}
