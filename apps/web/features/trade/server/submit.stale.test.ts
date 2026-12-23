import { describe, expect, it } from "vitest";
import { createKeyring } from "@/server/auth/trade";
import { signer, testKeypair } from "@/server/test/transactions";
import { GENESIS_HASHES } from "@/server/rpc";
import { type MainnetRpc } from "./rpc";
import { memoryReceipts, memoryTradeStore } from "./store";
import { getTrade, type SubmitDeps } from "./submit";

const keyring = createKeyring("submit-test-trade-secret-not-for-production!");
const taker = signer.publicKey.toBase58();
const SIGNATURE = "1".repeat(88);

function harness(overrides: { statuses?: () => unknown } = {}) {
  const calls: string[] = [];
  const rpc: MainnetRpc = async <T>(method: string): Promise<T> => {
    calls.push(method);
    if (method === "getGenesisHash") return GENESIS_HASHES["mainnet-beta"] as T;
    if (method === "getBlockHeight") return 50 as T;
    if (method === "getSignatureStatuses") {
      if (overrides.statuses) return overrides.statuses() as T;
      return {
        value: [{ err: null, confirmationStatus: "confirmed", slot: 7 }],
      } as T;
    }
    if (method === "getBlockTime") return 1_800_000_000 as T;
    throw new Error(`unexpected ${method}`);
  };
  const store = memoryTradeStore();
  const deps: SubmitDeps = {
    keyring,
    rpc,
    store,
    receipts: memoryReceipts(),
    jito: null,
    sleep: async () => {},
    v1Active: async () => true,
    confirmAttempts: 2,
  };
  return { calls, deps, store };
}

describe("getTrade", () => {
  it("leaves a live submit alone and settles a stale one from chain", async () => {
    const staleAt = new Date(Date.now() - 60_000).toISOString();
    const freshAt = new Date().toISOString();
    const submitting = (id: string, updatedAt: string) => ({
      id,
      taker,
      mode: "single" as const,
      transactionVersion: 0 as const,
      signatures: [SIGNATURE],
      bundleId: null,
      status: "submitting" as const,
      lastValidBlockHeight: 100,
      receipt: {
        kind: "spot" as const,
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
      submittedAt: updatedAt,
      updatedAt,
      slot: null,
      error: null,
    });

    const live = harness();
    await live.store.claim(submitting("fresh", freshAt));
    expect(await getTrade("fresh", live.deps)).toMatchObject({
      status: "submitting",
    });
    expect(live.calls).toEqual([]);

    const landed = harness();
    await landed.store.claim(submitting("stale", staleAt));
    expect(await getTrade("stale", landed.deps)).toMatchObject({
      status: "confirmed",
    });

    const waiting = harness({ statuses: () => ({ value: [null] }) });
    await waiting.store.claim(submitting("waiting", staleAt));
    expect(await getTrade("waiting", waiting.deps)).toMatchObject({
      status: "pending",
    });
  });
});
