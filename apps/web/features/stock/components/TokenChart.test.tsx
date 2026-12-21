// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { buildCsp } from "../../../server/csp";
import { CHART_PROVIDERS } from "../token-charts";
import { TokenChart } from "./TokenChart";

afterEach(cleanup);

const MINT = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
const frames = () => [...document.querySelectorAll("iframe")];

describe("TokenChart", () => {
  it("frames DexScreener first and requests nothing from GMGN", () => {
    render(<TokenChart mint={MINT} symbol="AAPLx" />);
    expect(frames().map((f) => new URL(f.src).host)).toEqual([
      "dexscreener.com",
    ]);
    expect(frames()[0]!.src).toContain(`/solana/${MINT}?embed=1`);
  });

  it("switches to GMGN, with the link and attribution following", async () => {
    render(<TokenChart mint={MINT} symbol="AAPLx" />);
    await userEvent.click(screen.getByRole("tab", { name: "GMGN" }));
    expect(frames().map((f) => f.src)).toEqual([
      `https://www.gmgn.cc/kline/sol/${MINT}?theme=dark&interval=15`,
    ]);
    expect(
      screen.getByRole("link", { name: "Open on GMGN" }).getAttribute("href"),
    ).toBe(`https://gmgn.ai/sol/token/${MINT}`);
    expect(screen.getByText(/data by GMGN, a third party/)).toBeTruthy();
  });

  it("never lets a provider navigate the page", () => {
    render(<TokenChart mint={MINT} symbol="AAPLx" />);
    expect(frames()[0]!.getAttribute("sandbox")).not.toContain(
      "top-navigation",
    );
  });

  it("every provider host is allowed by the CSP", () => {
    const frameSrc = buildCsp({ nonce: "n", env: {}, development: false })
      .split("; ")
      .find((d) => d.startsWith("frame-src"));
    for (const p of CHART_PROVIDERS)
      expect(frameSrc).toContain(new URL(p.embedUrl(MINT)).origin);
  });
});
