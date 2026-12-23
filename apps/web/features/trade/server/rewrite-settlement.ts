import "server-only";
import { MAINNET_SOL_MINT } from "@/lib/sdk/trade/types";
import { AppError } from "@/server/errors";
import type { QuotedTradeStore } from "./quoted-store";
import type { MainnetRpc, RpcAccount, SimulationResult } from "./rpc";
import { tokenBalance } from "./settlement";

/**
 * A wallet may return a signed rewrite of the reviewed transaction (Solflare signs the
 * enriched simulation). Accept it only when simulation still delivers every reviewed
 * minimum and the wallet debit stays within the quote plus a priority-fee margin.
 */

/** Extra lamports a wallet priority fee may add on top of the quoted debit. */
export const REWRITE_FEE_MARGIN_LAMPORTS = 2_000_000n;

const refuse = (detail: string) =>
  new AppError("TRANSACTION_MISMATCH", { detail });

export async function assertRewrittenTradeSettles(input: {
  requestId: string;
  signed: readonly string[];
  quotes: QuotedTradeStore;
  rpc: MainnetRpc;
  simulate: (
    transaction: string,
    addresses: readonly string[],
  ) => Promise<SimulationResult>;
  now?: number;
}): Promise<void> {
  const quote = await input.quotes.get(input.requestId);
  if (!quote || quote.expiresAt <= (input.now ?? Date.now()))
    throw refuse("wallet rewrite has no live quote snapshot");
  if (quote.legs.length === 0)
    throw refuse("wallet rewrite has no reviewed legs");

  const addresses = [
    ...quote.legs.map((leg) => leg.destination),
    ...(quote.inputAccount ? [quote.inputAccount] : []),
    quote.taker,
  ];
  const before = await input.rpc<{ value: RpcAccount[] }>(
    "getMultipleAccounts",
    [addresses, { encoding: "base64", commitment: "confirmed" }],
  );
  if (before.value.length !== addresses.length)
    throw refuse("wallet rewrite balances could not be read");

  const walletIndex = addresses.length - 1;
  const inputIndex = quote.inputAccount ? addresses.length - 2 : -1;
  let walletDebit = 0n;
  let inputDebit = 0n;

  for (const [index, transaction] of input.signed.entries()) {
    const simulation = await input.simulate(transaction, addresses);
    const after = simulation.accounts;
    if (!after || after.length !== addresses.length)
      throw refuse("wallet rewrite could not be simulated");
    for (const [legIndex, leg] of quote.legs.entries()) {
      if (leg.tx !== index) continue;
      const delivered =
        tokenBalance(after[legIndex], leg.mint, quote.taker) -
        tokenBalance(before.value[legIndex], leg.mint, quote.taker);
      if (delivered < BigInt(leg.minimumAmount))
        throw refuse("wallet rewrite missed a reviewed minimum output");
    }
    if (inputIndex >= 0) {
      const spent =
        tokenBalance(before.value[inputIndex], quote.inputMint, quote.taker) -
        tokenBalance(after[inputIndex], quote.inputMint, quote.taker);
      if (spent > 0n) inputDebit += spent;
    }
    const walletBefore = before.value[walletIndex];
    const walletAfter = after[walletIndex];
    if (
      !walletBefore ||
      !walletAfter ||
      !Number.isSafeInteger(walletBefore.lamports) ||
      !Number.isSafeInteger(walletAfter.lamports)
    )
      throw refuse("wallet rewrite SOL balance could not be read");
    const debit = BigInt(walletBefore.lamports) - BigInt(walletAfter.lamports);
    if (debit > 0n) walletDebit += debit;
  }

  if (
    quote.inputMint !== MAINNET_SOL_MINT &&
    inputDebit > BigInt(quote.inAmount)
  )
    throw refuse("wallet rewrite spent more than the reviewed input");
  if (walletDebit > BigInt(quote.walletDebit) + REWRITE_FEE_MARGIN_LAMPORTS)
    throw refuse("wallet rewrite spent more SOL than the reviewed trade");
}
