import { Buffer } from "buffer";
import { inspectWalletTransaction } from "./mainnet";

export type LookupTableAddresses = Readonly<Record<string, readonly string[]>>;

/**
 * Replace the blockhash on an unsigned transaction without changing its instructions, accounts,
 * fee payer or v1 resource limits. Used immediately before the wallet signs, so approval starts
 * with a full validity window. Lookup-table transactions need the table contents that compiled
 * the original message.
 */
export async function replaceTransactionLifetime(
  encoded: string,
  lifetime: { blockhash: string; lastValidBlockHeight: number },
  lookupTables: LookupTableAddresses = {},
): Promise<string> {
  if (
    !Number.isSafeInteger(lifetime.lastValidBlockHeight) ||
    lifetime.lastValidBlockHeight <= 0
  )
    throw new Error("Invalid transaction blockheight.");
  const kit = await import("@solana/kit");
  const { message } = await inspectWalletTransaction(encoded);
  const lookups =
    "addressTableLookups" in message ? (message.addressTableLookups ?? []) : [];
  for (const lookup of lookups) {
    if (!lookupTables[lookup.lookupTableAddress]?.length)
      throw new Error(
        "Refreshing a lookup-table transaction needs its table accounts.",
      );
  }
  const decompiled = kit.decompileTransactionMessage(
    message as Parameters<typeof kit.decompileTransactionMessage>[0],
    lookups.length
      ? {
          addressesByLookupTableAddress: Object.fromEntries(
            Object.entries(lookupTables).map(([table, addresses]) => [
              table,
              addresses.map((address) => kit.address(address)),
            ]),
          ),
        }
      : undefined,
  );
  const refreshed = kit.setTransactionMessageLifetimeUsingBlockhash(
    {
      blockhash: kit.blockhash(lifetime.blockhash),
      lastValidBlockHeight: BigInt(lifetime.lastValidBlockHeight),
    },
    decompiled,
  );
  const compiled = kit.compileTransaction(
    refreshed as Parameters<typeof kit.compileTransaction>[0],
  );
  const bytes = kit
    .getTransactionEncoder()
    .encode(
      compiled as Parameters<
        ReturnType<typeof kit.getTransactionEncoder>["encode"]
      >[0],
    );
  return Buffer.from(bytes).toString("base64");
}

/** The blockhash a signed or unsigned transaction will be judged against. */
export async function transactionBlockhash(encoded: string): Promise<string> {
  const { message } = await inspectWalletTransaction(encoded);
  if (!message.lifetimeToken) throw new Error("Transaction has no blockhash.");
  return message.lifetimeToken;
}
