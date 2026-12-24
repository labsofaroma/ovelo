import { describe, expect, it } from "vitest";
import { createKeyring } from "@/server/auth/trade";
import { authorizeTransactions } from "@/server/auth/trade-transactions";
import { signer, testKeypair, v0Transfer } from "@/server/test/transactions";
import { transactionBlockhash } from "@/lib/sdk/baskets/lifetime";
import { memoryQuotedTradeStore } from "./quoted-store";
import { refreshQuoteLifetime } from "./refresh";
import type { MainnetRpc } from "./rpc";

const keyring = createKeyring("refresh-test-trade-secret-not-for-production!");
const taker = signer.publicKey.toBase58();
const fresh = testKeypair(8).publicKey.toBase58();

describe("refreshQuoteLifetime", () => {
  it("reissues the reviewed transaction with a new blockhash and the same expiry", async () => {
    const unsigned = v0Transfer(5);
    const expiresAt = Date.now() + 60_000;
    const authorized = await authorizeTransactions(
      {
        transactions: [unsigned],
        taker,
        expiresAt,
        lastValidBlockHeight: 100,
        receipt: {
          kind: "spot",
          basketId: null,
          inputMint: testKeypair(2).publicKey.toBase58(),
          inAmount: "1000050",
          legs: [
            {
              mint: testKeypair(4).publicKey.toBase58(),
              inputAmount: "1000000",
              outAmount: "10",
              minimumAmount: "9",
              tx: 0,
            },
          ],
        },
      },
      keyring,
    );
    const quotes = memoryQuotedTradeStore();
    await quotes.save({
      requestId: authorized.requestId,
      taker,
      inputMint: testKeypair(2).publicKey.toBase58(),
      inputAccount: null,
      inAmount: "1000050",
      walletDebit: "20000",
      legs: [
        {
          mint: testKeypair(4).publicKey.toBase58(),
          minimumAmount: "9",
          tx: 0,
          destination: testKeypair(6).publicKey.toBase58(),
        },
      ],
      expiresAt,
      transactions: [unsigned],
    });
    const rpc: MainnetRpc = async <T>(method: string): Promise<T> => {
      if (method === "getLatestBlockhash")
        return {
          value: { blockhash: fresh, lastValidBlockHeight: 250 },
        } as T;
      if (method === "simulateTransaction")
        return { value: { err: null, unitsConsumed: 1 } } as T;
      throw new Error(`unexpected ${method}`);
    };
    const refreshed = await refreshQuoteLifetime(authorized.authorization, {
      keyring,
      rpc,
      quotes,
    });
    expect(refreshed.requestId).not.toBe(authorized.requestId);
    expect(refreshed.expiresAt).toBe(expiresAt);
    expect(refreshed.lastValidBlockHeight).toBe(250);
    expect(await transactionBlockhash(refreshed.transactions[0]!)).toBe(fresh);
    expect(await quotes.get(refreshed.requestId)).toMatchObject({
      inAmount: "1000050",
      transactions: refreshed.transactions,
    });
  });
});
