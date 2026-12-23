import { describe, expect, it } from "vitest";
import { inspectWalletTransaction } from "@/lib/sdk/baskets/mainnet";
import {
  reorderV1Accounts,
  v0Transfer,
  v1Transfer,
  v1TwoTransfers,
} from "../test/transactions";
import {
  canonicalMessageHash,
  type CanonicalCompiledMessage,
} from "./canonical-message";

async function hashOf(encoded: string) {
  const { message } = await inspectWalletTransaction(encoded);
  return canonicalMessageHash(message as CanonicalCompiledMessage);
}

describe("canonicalMessageHash", () => {
  it("is unchanged when a v1 wallet reorders static accounts", async () => {
    const original = await v1TwoTransfers();
    const reordered = await reorderV1Accounts(original);
    expect(reordered).not.toBe(original);
    expect(await hashOf(reordered)).toBe(await hashOf(original));
  });

  it("changes when the reviewed transfer or blockhash changes", async () => {
    const original = await hashOf(await v1Transfer(1));
    expect(await hashOf(await v1Transfer(2))).not.toBe(original);
    expect(await hashOf(v0Transfer(1))).not.toBe(original);
  });

  it("matches the same v0 transfer signed or unsigned", async () => {
    expect(await hashOf(v0Transfer(1, { signed: true }))).toBe(
      await hashOf(v0Transfer(1)),
    );
  });
});
