import "server-only";
import { AddressLookupTableAccount, PublicKey } from "@solana/web3.js";
import {
  replaceTransactionLifetime,
  type LookupTableAddresses,
} from "@/lib/sdk/baskets/lifetime";
import { inspectWalletTransaction } from "@/lib/sdk/baskets/mainnet";
import { authorizeTransactions } from "@/server/auth/trade-transactions";
import { openAuthorization, type TradeKeyring } from "@/server/auth/trade";
import { AppError } from "@/server/errors";
import type { QuotedTradeStore } from "./quoted-store";
import { latestBlockhash, simulateTransaction, type MainnetRpc } from "./rpc";

/**
 * Rebuild the reviewed unsigned transactions with a fresh blockhash immediately before the
 * wallet signs. Amounts, minimums and expiry stay the quote the user already reviewed.
 */
export async function refreshQuoteLifetime(
  authorization: unknown,
  deps: {
    keyring: TradeKeyring;
    rpc: MainnetRpc;
    quotes: QuotedTradeStore;
    now?: number;
  },
): Promise<{
  requestId: string;
  authorization: string;
  transactions: string[];
  expiresAt: number;
  lastValidBlockHeight: number;
  transactionVersion: 0 | 1;
}> {
  const payload = openAuthorization(authorization, deps.keyring, {
    now: deps.now,
  });
  const quote = await deps.quotes.get(payload.requestId);
  if (
    !quote ||
    quote.taker !== payload.taker ||
    quote.expiresAt <= (deps.now ?? Date.now()) ||
    !quote.transactions?.length
  )
    throw new AppError("QUOTE_EXPIRED", {
      detail: "refresh has no live reviewed transactions",
    });

  const lifetime = await latestBlockhash(deps.rpc);
  const lookups = await lookupTablesFor(quote.transactions, deps.rpc);
  const transactions = await Promise.all(
    quote.transactions.map((transaction) =>
      replaceTransactionLifetime(transaction, lifetime, lookups),
    ),
  );
  for (const transaction of transactions)
    await simulateTransaction(transaction, [], deps.rpc);

  const authorized = await authorizeTransactions(
    {
      transactions,
      taker: payload.taker,
      expiresAt: payload.expiresAt,
      lastValidBlockHeight: lifetime.lastValidBlockHeight,
      receipt: payload.receipt,
    },
    deps.keyring,
  );
  await deps.quotes.save({
    ...quote,
    requestId: authorized.requestId,
    transactions,
  });
  return {
    requestId: authorized.requestId,
    authorization: authorized.authorization,
    transactions,
    expiresAt: payload.expiresAt,
    lastValidBlockHeight: lifetime.lastValidBlockHeight,
    transactionVersion: payload.transactionVersion,
  };
}

async function lookupTablesFor(
  transactions: readonly string[],
  rpc: MainnetRpc,
): Promise<LookupTableAddresses> {
  const tables = new Set<string>();
  for (const transaction of transactions) {
    const { message } = await inspectWalletTransaction(transaction);
    const lookups =
      "addressTableLookups" in message
        ? (message.addressTableLookups ?? [])
        : [];
    for (const lookup of lookups) tables.add(lookup.lookupTableAddress);
  }
  if (!tables.size) return {};
  const keys = [...tables];
  const { value } = await rpc<{
    value: ({ data: [string, string]; owner: string } | null)[];
  }>("getMultipleAccounts", [
    keys,
    { encoding: "base64", commitment: "confirmed" },
  ]);
  if (value.length !== keys.length)
    throw new AppError("UPSTREAM_UNAVAILABLE", {
      detail: "lookup tables unavailable for refresh",
    });
  const out: Record<string, string[]> = {};
  for (const [index, key] of keys.entries()) {
    const account = value[index];
    if (!account)
      throw new AppError("QUOTE_EXPIRED", {
        detail: "lookup table missing at refresh",
      });
    const state = AddressLookupTableAccount.deserialize(
      Buffer.from(account.data[0], "base64"),
    );
    out[key] = state.addresses.map((address) =>
      new PublicKey(address).toBase58(),
    );
  }
  return out;
}
