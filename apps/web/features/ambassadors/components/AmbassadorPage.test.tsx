// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AmbassadorPage } from "./AmbassadorPage";

afterEach(cleanup);

describe("AmbassadorPage", () => {
  it("states the published limits and that the program is live on Discord", () => {
    render(<AmbassadorPage />);
    expect(
      screen.getByRole("heading", {
        name: "Explain Ovelo where people already talk",
      }),
    ).toBeTruthy();
    expect(document.body.textContent).toMatch(/platform fee is 1%/);
    expect(document.body.textContent).toMatch(/not collecting it now/);
    expect(document.body.textContent).toMatch(
      /\$OVELOSFUN is live on pump\.fun/,
    );
    expect(document.body.textContent).toMatch(
      /ambassador program is live on Discord/,
    );
    expect(document.body.textContent).toMatch(
      /Content posting on X is the main rule/,
    );
    expect(document.body.textContent).toMatch(
      /ambassador program pool is \$10,000 for every 2 months/,
    );
    expect(document.body.textContent).not.toMatch(
      /USDC stipend|fee rebate|48 hours/i,
    );
    expect(
      screen.getAllByRole("link", { name: "Discord" })[0]?.getAttribute("href"),
    ).toBe("https://discord.gg/XsC6dzZ8EC");
    expect(
      screen.getByRole("link", { name: /Ovelo on X/ }).getAttribute("href"),
    ).toBe("https://x.com/ovelofun");
    expect(
      screen
        .getAllByRole("link", { name: "Telegram" })[0]
        ?.getAttribute("href"),
    ).toBe("https://t.me/ovelofun");
    expect(
      screen.getAllByRole("link", { name: "Apply" })[0]?.getAttribute("href"),
    ).toBe("#apply");
    expect(
      screen.getByRole("navigation", { name: "On this page" }),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /@/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Copy application" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Name or public handle")).toBeNull();
    expect(document.body.textContent).toMatch(
      /This page has no application form and stores no answers/,
    );
  });
});
