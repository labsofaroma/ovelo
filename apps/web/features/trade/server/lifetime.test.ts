import { describe, expect, it } from "vitest";
import {
  testKeypair,
  v0Transfer,
  v1TwoTransfers,
} from "@/server/test/transactions";
import {
  replaceTransactionLifetime,
  transactionBlockhash,
} from "@/lib/sdk/baskets/lifetime";
import { inspectWalletTransaction } from "@/lib/sdk/baskets/mainnet";

const next = testKeypair(8).publicKey.toBase58();

describe("replaceTransactionLifetime", () => {
  it("changes only the blockhash of a v0 and a v1 transaction", async () => {
    for (const encoded of [v0Transfer(5), await v1TwoTransfers()]) {
      const before = await inspectWalletTransaction(encoded);
      const refreshed = await replaceTransactionLifetime(encoded, {
        blockhash: next,
        lastValidBlockHeight: 500,
      });
      const after = await inspectWalletTransaction(refreshed);
      expect(await transactionBlockhash(refreshed)).toBe(next);
      expect(after.message.version).toBe(before.message.version);
      expect(after.message.staticAccounts).toEqual(
        before.message.staticAccounts,
      );
      expect(refreshed).not.toBe(encoded);
    }
  });
});
