import "server-only";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { tradeEvent } from "@/server/telemetry";
import { sendJitoBundle, type JitoRpc } from "./bundle";
import { RpcError, type MainnetRpc } from "./rpc";
import { RpcUnavailable } from "./rpc-pool";
import type { TradeRecord } from "./store";

/**
 * First broadcast keeps preflight on, so a transaction the cluster would reject is not sent.
 * `maxRetries` is omitted: the RPC then retries until the transaction finalizes or its blockhash
 * expires. A small retry cap is how an accepted send can disappear and later look expired.
 */
export const SEND_OPTIONS = {
  encoding: "base64",
  skipPreflight: false,
  preflightCommitment: "confirmed",
} as const;

/** A later send of the same signed bytes. Preflight already passed; the cluster decides landing. */
const REBROADCAST_OPTIONS = {
  encoding: "base64",
  skipPreflight: true,
} as const;

export type SendDeps = {
  rpc: MainnetRpc;
  resend?: () => MainnetRpc | null;
  jito: JitoRpc | null;
};

/**
 * sendTransaction of the exact signed string. Only a failover-worthy transport failure moves the
 * same string to the other endpoint; a JSON-RPC refusal is final and propagates as RpcError.
 */
export async function sendSigned(
  signedTransaction: string,
  tradeId: string,
  deps: SendDeps,
): Promise<void> {
  try {
    await deps.rpc<string>("sendTransaction", [
      signedTransaction,
      SEND_OPTIONS,
    ]);
    return;
  } catch (error) {
    const other =
      error instanceof RpcUnavailable && error.failover
        ? deps.resend?.()
        : null;
    if (!other) throw error;
    tradeEvent("submit.resend", { tradeId }, "warning");
    try {
      await other<string>("sendTransaction", [signedTransaction, SEND_OPTIONS]);
    } catch (second) {
      // The first send may have reached the cluster, so a refusal here proves nothing: unknown.
      throw new AppError("UPSTREAM_UNAVAILABLE", {
        detail: "re-send after an uncertain first send did not succeed",
        cause: second,
      });
    }
  }
}

/**
 * Send the same signed bytes again while the trade is still pending. A refusal here does not
 * rewrite the outcome: the first broadcast was already accepted, and the next status poll decides.
 */
export async function rebroadcastPending(
  record: TradeRecord,
  deps: SendDeps,
): Promise<void> {
  const signed = record.signedTransactions;
  if (!signed?.length) return;
  try {
    if (record.mode === "bundle") {
      if (!deps.jito) return;
      record.bundleId = await sendJitoBundle(signed, deps.jito);
      return;
    }
    for (const transaction of signed) {
      try {
        await deps.rpc<string>("sendTransaction", [
          transaction,
          REBROADCAST_OPTIONS,
        ]);
      } catch (error) {
        const other =
          error instanceof RpcUnavailable && error.failover
            ? deps.resend?.()
            : null;
        if (!other) throw error;
        await other<string>("sendTransaction", [
          transaction,
          REBROADCAST_OPTIONS,
        ]);
      }
    }
  } catch (error) {
    if (error instanceof RpcError)
      logger.warn(
        { tradeId: record.id, err: error },
        "trade rebroadcast was refused; still tracking the first send",
      );
    else
      logger.warn(
        { tradeId: record.id, err: error },
        "trade rebroadcast did not complete; still tracking",
      );
  }
}
