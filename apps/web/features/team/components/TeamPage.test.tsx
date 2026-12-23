// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TeamPage } from "./TeamPage";

afterEach(cleanup);

describe("TeamPage", () => {
  it("publishes the named CEO and the contractor locations", () => {
    render(<TeamPage />);
    expect(
      screen.getByRole("heading", { name: "Built by Amaan Sayyad" }),
    ).toBeTruthy();
    expect(document.body.textContent).toMatch(/CEO of Ovelo/);
    expect(document.body.textContent).toMatch(
      /USA, Europe, Nigeria, Turkey, and India/,
    );
    expect(
      screen
        .getAllByRole("link", { name: /@amaanbiz/ })[0]
        ?.getAttribute("href"),
    ).toBe("https://x.com/amaanbiz");
    expect(
      screen.getByRole("link", { name: "@ovelofun on X" }).getAttribute("href"),
    ).toBe("https://x.com/ovelofun");
  });
});
