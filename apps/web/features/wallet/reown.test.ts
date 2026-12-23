import { describe, expect, it } from "vitest";
import {
  REOWN_FEATURED_WALLET_IDS,
  reownProjectId,
  reownSessionStored,
} from "./reown";

describe("Reown project ID and session", () => {
  it("accepts a 32-character hex project ID and rejects anything else", () => {
    expect(reownProjectId("5543b5c8ab38dd53e8053cc654bd71dd")).toBe(
      "5543b5c8ab38dd53e8053cc654bd71dd",
    );
    expect(reownProjectId("")).toBeNull();
    expect(reownProjectId("not-a-project")).toBeNull();
    expect(reownProjectId(undefined)).toBeNull();
  });

  it("restores only a stored Solana AppKit namespace", () => {
    const store = (value: string | null) => ({
      getItem: () => value,
    });
    expect(reownSessionStored(store("solana"))).toBe(true);
    expect(reownSessionStored(store("eip155,solana"))).toBe(true);
    expect(reownSessionStored(store("eip155"))).toBe(false);
    expect(reownSessionStored(store(null))).toBe(false);
    expect(reownSessionStored(null)).toBe(false);
  });

  it("features the three Solana wallets named in the install guides", () => {
    expect(REOWN_FEATURED_WALLET_IDS).toHaveLength(3);
    expect(new Set(REOWN_FEATURED_WALLET_IDS).size).toBe(3);
    for (const id of REOWN_FEATURED_WALLET_IDS)
      expect(id).toMatch(/^[0-9a-f]{64}$/);
  });
});
