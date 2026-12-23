import { describe, expect, it, vi } from "vitest";
import {
  messageSignerFor,
  signWithProvider,
  WALLET_ACCOUNT_STALE,
  type StandardAccount,
  type StandardWallet,
} from "./stack/reown-signing";
import { encode } from "./stack/signing";

const address = "GPGofWZoDuY7TmuKznT2fwU39EEZJ9XtPqVjWsqWAb7A";
const message = new TextEncoder().encode("Ovelo terms");

function account(): StandardAccount {
  return {
    address,
    features: ["solana:signMessage", "solana:signTransaction"],
  };
}

/** Solflare keeps one account object and throws if a different object is passed. */
function solflareWallet(initial: StandardAccount) {
  let current = initial;
  const wallet: StandardWallet = {
    get accounts() {
      return [current];
    },
    features: {
      "solana:signMessage": {
        signMessage: vi.fn(async ({ account: passed, message: bytes }) => {
          if (passed !== current) throw new Error("Invalid account");
          return [
            { signedMessage: bytes, signature: new Uint8Array(64).fill(3) },
          ];
        }),
      },
      "solana:signTransaction": {
        supportedTransactionVersions: [0, 1],
        signTransaction: vi.fn(async ({ account: passed, transaction }) => {
          if (passed !== current) throw new Error("Invalid account");
          return [{ signedTransaction: new Uint8Array([...transaction, 1]) }];
        }),
      },
    },
  };
  return {
    wallet,
    replace() {
      current = account();
      return current;
    },
    clear() {
      current = { address: "", features: [] };
      Object.defineProperty(wallet, "accounts", { get: () => [] });
    },
  };
}

describe("Reown signing uses the wallet's live account", () => {
  it("signs a message after Solflare replaces the account object", async () => {
    const first = account();
    const { wallet, replace } = solflareWallet(first);
    const sign = messageSignerFor({ wallet }, address);
    expect(sign).toBeTypeOf("function");
    const next = replace();
    expect(next).not.toBe(first);
    await expect(sign!(message)).resolves.toEqual(new Uint8Array(64).fill(3));
    expect(wallet.features["solana:signMessage"]).toMatchObject({
      signMessage: expect.any(Function),
    });
    const feature = wallet.features["solana:signMessage"] as {
      signMessage: ReturnType<typeof vi.fn>;
    };
    expect(feature.signMessage.mock.calls[0]![0].account).toBe(next);
  });

  it("signs a transaction with the account object the wallet currently holds", async () => {
    const first = account();
    const { wallet, replace } = solflareWallet(first);
    const next = replace();
    const unsigned = encode(new Uint8Array([7, 7, 7]));
    await expect(
      signWithProvider({
        provider: { wallet },
        address,
        unsigned: [unsigned],
        version: 0,
        chain: "solana:mainnet",
        deserializeV0: () => {
          throw new Error("standard wallet");
        },
      }),
    ).resolves.toEqual([encode(new Uint8Array([7, 7, 7, 1]))]);
    const feature = wallet.features["solana:signTransaction"] as {
      signTransaction: ReturnType<typeof vi.fn>;
    };
    expect(feature.signTransaction.mock.calls[0]![0].account).toBe(next);
  });

  it("asks the user to reconnect when the live account is gone", async () => {
    const first = account();
    const { wallet, clear } = solflareWallet(first);
    const sign = messageSignerFor({ wallet }, address);
    clear();
    await expect(sign!(message)).rejects.toThrow(WALLET_ACCOUNT_STALE);
  });
});
