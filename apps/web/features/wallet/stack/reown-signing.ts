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

export function versionsFor(
  provider: ReownProvider,
  address: string,
): TransactionVersion[] {
  const wallet = standardWalletOf(provider);
  if (wallet) {
    const feature = wallet.features["solana:signTransaction"] as
      StandardSignFeature | undefined;
    const account = wallet.accounts.find((item) => item.address === address);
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
    const account = wallet.accounts.find((item) => item.address === address);
    const standard = wallet.features["solana:signMessage"] as
      StandardMessageFeature | undefined;
    if (
      standard?.signMessage &&
      account?.features?.includes("solana:signMessage")
    )
      return (message) => signMessageWithStandard(standard, account, message);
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
    const account = wallet.accounts.find((item) => item.address === address);
    if (!feature || !account)
      throw new Error("This wallet cannot sign transactions.");
    return signWithStandard(feature, account, unsigned, chain);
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
