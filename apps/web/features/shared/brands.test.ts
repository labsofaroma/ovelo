import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ISSUER_LABEL, PRICE_SOURCE_LABEL } from "../markets/labels";
import { CHART_PROVIDERS } from "../stock/token-charts";
import { WALLET_INSTALL_GUIDES } from "../wallet/onboarding";
import { BRANDS, brandsIn } from "./brands";

const PUBLIC = join(import.meta.dirname, "..", "..", "public");
const FOLDER = join(PUBLIC, "images", "integrations");

describe("brands", () => {
  it("every logo is a bundled file", () => {
    for (const { src } of Object.values(BRANDS))
      expect(existsSync(join(PUBLIC, src)), src).toBe(true);
  });

  it("every integration logo records where it came from", () => {
    const sources = JSON.parse(
      readFileSync(join(FOLDER, "sources.json"), "utf8"),
    ) as Record<string, unknown>;
    for (const file of readdirSync(FOLDER))
      if (file !== "sources.json") expect(sources[file], file).toBeTruthy();
  });

  it("finds services in reading order and ignores lookalikes", () => {
    expect(brandsIn("xStocks issuer catalog, Jupiter Tokens V2")).toEqual([
      "xstocks",
      "jupiter",
    ]);
    expect(brandsIn("Solana mainnet RPC balances")).toEqual(["solana"]);
    expect(brandsIn("Buy on Pump.fun")).toEqual(["pumpfun"]);
    for (const text of ["Buy $OVELO", "Other issuer", "NVDAx", "", null])
      expect(brandsIn(text)).toEqual([]);
  });

  it("covers every issuer, price source, chart and wallet the app names", () => {
    for (const label of [
      ISSUER_LABEL.xstocks,
      ISSUER_LABEL.prestocks,
      ISSUER_LABEL.backpack,
      ...Object.values(PRICE_SOURCE_LABEL),
      ...CHART_PROVIDERS.map((p) => p.label),
      ...WALLET_INSTALL_GUIDES.map((g) => g.name),
    ])
      expect(brandsIn(label), label).toHaveLength(1);
  });
});
