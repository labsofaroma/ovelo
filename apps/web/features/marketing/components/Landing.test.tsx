// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../shared/routes";
import { privacyDocument } from "../content/privacy";
import { termsDocument } from "../content/terms";
import { Landing } from "./Landing";

// The header search opens results through the app router, which a unit test does not mount.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(cleanup);

/** Internal routes plus the landing's own in-page anchor ("How it works"). */
const internal = new Set<string>([
  ...Object.values(routes).filter((r) => typeof r === "string"),
  "#how-it-works",
]);

describe("Landing links and button texts", () => {
  it("does not say spot trading is still coming (it is live since M9)", () => {
    render(<Landing />);
    expect(document.body.textContent).not.toMatch(/Coming to this preview/);
  });

  it("has distinct call-to-action texts and only internal, named links", () => {
    render(<Landing />);
    const links = within(screen.getByRole("main")).getAllByRole("link");
    const texts = links.map((a) => a.textContent?.trim() ?? "");
    expect(texts).toContain("Explore markets");
    expect(texts).toContain("Start with paper practice");
    expect(texts).toContain("Launch app");
    expect(texts).not.toContain("Open markets");
    for (const link of links) {
      expect(link.textContent?.trim()).not.toBe("");
      expect(internal.has(link.getAttribute("href") ?? "")).toBe(true);
    }
  });
});

describe("Landing footer", () => {
  const footer = () => {
    render(<Landing />);
    return within(screen.getByRole("contentinfo"));
  };

  it("links only to our own pages, llms.txt and the public repository", () => {
    const anchors = new Set(
      [
        ...termsDocument.sections.map((s) => "id" in s && `/terms#${s.id}`),
        ...privacyDocument.sections.map((s) => "id" in s && `/privacy#${s.id}`),
      ].filter(Boolean),
    );
    for (const link of footer().getAllByRole("link")) {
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

  it("marks channels without a published address as Soon, not as links", () => {
    const view = footer();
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
