import { PublicKey } from "@solana/web3.js";
import { describe, expect, it } from "vitest";
import { MAINNET_SOL_MINT } from "@/lib/sdk/trade/types";
import { signer, testKeypair } from "@/server/test/transactions";
import { memoryQuotedTradeStore } from "./quoted-store";
import { assertRewrittenTradeSettles } from "./rewrite-settlement";
import type { RpcAccount } from "./rpc";

const taker = signer.publicKey.toBase58();
const destination = testKeypair(4).publicKey.toBase58();
const mint = testKeypair(5).publicKey.toBase58();

function tokenAccount(amount: bigint): RpcAccount {
  const data = Buffer.alloc(165);
  new PublicKey(mint).toBuffer().copy(data, 0);
  signer.publicKey.toBuffer().copy(data, 32);
  data.writeBigUInt64LE(amount, 64);
  return {
    data: [data.toString("base64"), "base64"],
    owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    executable: false,
    lamports: 2_039_280,
  };
}

function wallet(lamports: number): RpcAccount {
  return {
    data: ["", "base64"],
    owner: "11111111111111111111111111111111",
    executable: false,
    lamports,
  };
}

describe("assertRewrittenTradeSettles", () => {
  it("accepts a rewrite that still delivers the reviewed minimum", async () => {
    const quotes = memoryQuotedTradeStore();
    await quotes.save({
      requestId: "q1",
      taker,
      inputMint: MAINNET_SOL_MINT,
      inputAccount: null,
      inAmount: "100000",
      walletDebit: "120000",
      legs: [{ mint, minimumAmount: "9", tx: 0, destination }],
      expiresAt: Date.now() + 60_000,
    });
    await expect(
      assertRewrittenTradeSettles({
        requestId: "q1",
        signed: ["signed"],
        quotes,
        rpc: (async () => ({
          value: [tokenAccount(0n), wallet(10_000_000)],
        })) as never,
        simulate: async () => ({
          accounts: [tokenAccount(10n), wallet(9_870_000)],
        }),
      }),
    ).resolves.toBeUndefined();
  });

  it("refuses a rewrite that misses the reviewed minimum or spends extra SOL", async () => {
    const quotes = memoryQuotedTradeStore();
    await quotes.save({
      requestId: "q2",
      taker,
      inputMint: MAINNET_SOL_MINT,
      inputAccount: null,
      inAmount: "100000",
      walletDebit: "120000",
      legs: [{ mint, minimumAmount: "9", tx: 0, destination }],
      expiresAt: Date.now() + 60_000,
    });
    const rpc = (async () => ({
      value: [tokenAccount(0n), wallet(10_000_000)],
    })) as never;
    await expect(
      assertRewrittenTradeSettles({
        requestId: "q2",
        signed: ["signed"],
        quotes,
        rpc,
        simulate: async () => ({
          accounts: [tokenAccount(1n), wallet(9_870_000)],
        }),
      }),
    ).rejects.toMatchObject({ code: "TRANSACTION_MISMATCH" });
    await expect(
      assertRewrittenTradeSettles({
        requestId: "q2",
        signed: ["signed"],
        quotes,
        rpc,
        simulate: async () => ({
          accounts: [tokenAccount(10n), wallet(4_000_000)],
        }),
      }),
    ).rejects.toMatchObject({ code: "TRANSACTION_MISMATCH" });
  });
});
