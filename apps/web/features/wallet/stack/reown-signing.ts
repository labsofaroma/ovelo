import type { TransactionVersion } from "../context";
import {
  advertisedVersions,
  assertCanSign,
  checkedMessageSignature,
  decode,
  encode,
  signMessageWithStandard,
  signWithStandard,
  type StandardMessageFeature,
  type StandardSignFeature,
} from "./signing";

/**
 * Signing through the wallet Reown AppKit connected. Wallet Standard wallets sign the raw
 * transaction bytes, so V0 and V1 both work. Other AppKit providers (WalletConnect) sign a
 * deserialized V0 transaction only. Nothing here reads a private key.
 */

export type StandardAccount = {
  address: string;
  features?: readonly string[];
  chains?: readonly string[];
};

export type StandardWallet = {
  accounts: readonly StandardAccount[];
  features: Record<string, unknown>;
};

export type ReownProvider = {
  wallet?: StandardWallet;
  signMessage?: (message: Uint8Array) => Promise<Uint8Array>;
  signTransaction?: (
    transaction: unknown,
  ) => Promise<{ serialize(): Uint8Array }>;
  signAllTransactions?: (
    transactions: unknown[],
  ) => Promise<{ serialize(): Uint8Array }[]>;
};

export function standardWalletOf(
  provider: ReownProvider | undefined,
): StandardWallet | null {
  const wallet = provider?.wallet;
  if (!wallet || !Array.isArray(wallet.accounts) || !wallet.features)
    return null;
  return wallet;
}

/** The wallet's current account for this address. Wallets such as Solflare replace the object. */
export function liveStandardAccount(
  wallet: StandardWallet | null | undefined,
  address: string,
): StandardAccount | undefined {
  return wallet?.accounts.find((item) => item.address === address);
}

export const WALLET_ACCOUNT_STALE =
  "The wallet account changed. Reconnect the wallet and try again.";

function isInvalidAccount(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /invalid account/i.test(message);
}

export function versionsFor(
  provider: ReownProvider,
  address: string,
): TransactionVersion[] {
  const wallet = standardWalletOf(provider);
  if (wallet) {
    const feature = wallet.features["solana:signTransaction"] as
      StandardSignFeature | undefined;
    const account = liveStandardAccount(wallet, address);
    return advertisedVersions(
      feature?.supportedTransactionVersions,
      Boolean(
        account?.features?.includes("solana:signTransaction") &&
        feature?.signTransaction,
      ),
    );
  }
  return provider.signTransaction ? [0] : [];
}

export function messageSignerFor(
  provider: ReownProvider,
  address: string,
): ((message: Uint8Array) => Promise<Uint8Array>) | null {
  const wallet = standardWalletOf(provider);
  if (wallet) {
    const account = liveStandardAccount(wallet, address);
    const standard = wallet.features["solana:signMessage"] as
      StandardMessageFeature | undefined;
    if (
      standard?.signMessage &&
      account?.features?.includes("solana:signMessage")
    )
      return async (message) => {
        // Resolve the account at sign time. Solflare throws "Invalid account" when the
        // object is not the one it currently holds, and it replaces that object after connect.
        const liveWallet = standardWalletOf(provider) ?? wallet;
        const live = liveStandardAccount(liveWallet, address);
        const feature = liveWallet.features["solana:signMessage"] as
          StandardMessageFeature | undefined;
        if (!live || !feature?.signMessage)
          throw new Error(WALLET_ACCOUNT_STALE);
        try {
          return await signMessageWithStandard(feature, live, message);
        } catch (error) {
          if (!isInvalidAccount(error)) throw error;
          const again = liveStandardAccount(
            standardWalletOf(provider) ?? liveWallet,
            address,
          );
          if (!again || again === live) throw new Error(WALLET_ACCOUNT_STALE);
          try {
            return await signMessageWithStandard(feature, again, message);
          } catch (retryError) {
            if (isInvalidAccount(retryError))
              throw new Error(WALLET_ACCOUNT_STALE);
            throw retryError;
          }
        }
      };
    return null;
  }
  if (!provider.signMessage) return null;
  return async (message) =>
    checkedMessageSignature(message, {
      signature: await provider.signMessage!(message),
    });
}

export async function signWithProvider(input: {
  provider: ReownProvider;
  address: string;
  unsigned: readonly string[];
  version: TransactionVersion;
  chain: string;
  deserializeV0: (bytes: Uint8Array) => unknown;
}): Promise<string[]> {
  const { provider, address, unsigned, version, chain, deserializeV0 } = input;
  const versions = versionsFor(provider, address);
  assertCanSign(versions, version, unsigned.length);
  const wallet = standardWalletOf(provider);
  if (wallet) {
    const feature = wallet.features["solana:signTransaction"] as
      StandardSignFeature | undefined;
    const account = liveStandardAccount(wallet, address);
    if (!feature || !account)
      throw new Error("This wallet cannot sign transactions.");
    try {
      return await signWithStandard(feature, account, unsigned, chain);
    } catch (error) {
      if (!isInvalidAccount(error)) throw error;
      const liveWallet = standardWalletOf(provider) ?? wallet;
      const again = liveStandardAccount(liveWallet, address);
      const liveFeature = liveWallet.features["solana:signTransaction"] as
        StandardSignFeature | undefined;
      if (!again || again === account || !liveFeature)
        throw new Error(WALLET_ACCOUNT_STALE);
      try {
        return await signWithStandard(liveFeature, again, unsigned, chain);
      } catch (retryError) {
        if (isInvalidAccount(retryError)) throw new Error(WALLET_ACCOUNT_STALE);
        throw retryError;
      }
    }
  }
  if (version !== 0 || !provider.signTransaction)
    throw new Error("This wallet has not advertised v1 transaction signing.");
  const transactions = unsigned.map((tx) => deserializeV0(decode(tx)));
  const signed =
    provider.signAllTransactions && transactions.length > 1
      ? await provider.signAllTransactions(transactions)
      : await Promise.all(
          transactions.map((tx) => provider.signTransaction!(tx)),
        );
  if (signed.length !== unsigned.length)
    throw new Error("The wallet did not sign every reviewed transaction.");
  return signed.map((tx) => encode(tx.serialize()));
}
