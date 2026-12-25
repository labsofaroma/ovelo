"use client";

import { useCallback, useEffect, useReducer } from "react";
import { useSigner } from "../wallet/context";
import {
  flowReducer,
  initialFlow,
  PENDING_TRADE_KEY,
  type FlowError,
} from "./flow";
import { useFunnelEvents } from "../onboarding/useFunnelEvents";
import {
  useQuoteMutation,
  useRefreshMutation,
  useSubmitMutation,
  useTradeStatus,
} from "./queries";
import type { QuoteRequestBody } from "./schema";

/**
 * One client state machine for stock and basket trading (see flow.ts): quote →
 * review (with a live expiry clock) → the wallet signs the exact unsigned bytes → submit →
 * confirmation polling. The in-flight trade id is kept in sessionStorage so a refresh resumes
 * tracking instead of inviting a duplicate order.
 */

export type TradeTarget =
  { kind: "spot"; mint: string } | { kind: "basket"; basketId: string };

const toError = (error: unknown): FlowError => {
  const e = error as { code?: unknown; message?: unknown };
  return {
    code: typeof e?.code === "string" ? e.code : "INTERNAL",
    message:
      typeof e?.message === "string" && e.message
        ? e.message
        : "Something went wrong.",
  };
};

/** A refusal before the server stores the trade. A lost response must keep tracking. */
const SUBMIT_UNSENT = new Set([
  "NETWORK",
  "TIMEOUT",
  "INTERNAL",
  "INVALID_RESPONSE",
  "UPSTREAM_UNAVAILABLE",
  "SERVICE_UNAVAILABLE",
]);

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function useTradeFlow(target: TradeTarget) {
  const [state, dispatch] = useReducer(flowReducer, initialFlow);
  const signer = useSigner();
  const quoteMutation = useQuoteMutation();
  const refreshMutation = useRefreshMutation();
  const submitMutation = useSubmitMutation();

  // Recovery after refresh.
  useEffect(() => {
    const id = session()?.getItem(PENDING_TRADE_KEY);
    if (id) dispatch({ type: "RECOVER", tradeId: id });
  }, []);

  // Review clock: expire the quote the moment it lapses.
  useEffect(() => {
    if (state.step !== "review") return;
    const timer = setInterval(
      () => dispatch({ type: "TICK", now: Date.now() }),
      1_000,
    );
    return () => clearInterval(timer);
  }, [state.step]);

  // M11: consent-gated funnel events (first live quote, confirmed buy). Never blocks the flow.
  useFunnelEvents(state, target.kind);

  const tracking = state.step === "confirming" ? state.tradeId : null;
  const status = useTradeStatus(tracking);
  useEffect(() => {
    if (status.data) dispatch({ type: "STATUS", record: status.data });
  }, [status.data]);
  useEffect(() => {
    // A remembered id the server does not know was never submitted: stop tracking it.
    if ((status.error as { code?: string } | null)?.code === "NOT_FOUND") {
      session()?.removeItem(PENDING_TRADE_KEY);
      dispatch({ type: "UNTRACKED" });
    }
  }, [status.error]);
  useEffect(() => {
    if (state.step === "done") session()?.removeItem(PENDING_TRADE_KEY);
  }, [state.step]);

  const quote = useCallback(
    async (input: {
      amount: string;
      inputMint: string;
      slippageBps?: number;
    }) => {
      dispatch({ type: "QUOTE" });
      try {
        if (!signer)
          throw {
            code: "WALLET_REQUIRED",
            message:
              "Connect a mainnet wallet from the top bar to get a quote.",
          };
        const body: QuoteRequestBody = {
          target:
            target.kind === "spot"
              ? { kind: "spot", mint: target.mint }
              : { kind: "basket", basketId: target.basketId },
          inputMint: input.inputMint,
          amount: input.amount,
          taker: signer.address,
          slippageBps: input.slippageBps ?? 100,
          supportedTransactionVersions: signer.supportedTransactionVersions,
        };
        const response = await quoteMutation.mutateAsync(body);
        dispatch({ type: "QUOTED", quote: response });
      } catch (error) {
        dispatch({ type: "FAIL", error: toError(error) });
      }
    },
    [quoteMutation, signer, target],
  );

  const sign = useCallback(async () => {
    if (state.step !== "review") return;
    const quote = state.quote;
    const now = Date.now();
    dispatch({ type: "SIGN", now });
    if (now >= quote.expiresAt) return;
    let submittedId: string | null = null;
    try {
      if (!signer)
        throw { code: "WALLET_REQUIRED", message: "Reconnect your wallet." };
      // Fresh blockhash immediately before the wallet popup. The user still only approves.
      const ready = {
        ...quote,
        ...(await refreshMutation.mutateAsync({
          authorization: quote.authorization,
        })),
      };
      const signed = await signer.signTransactions(
        ready.transactions,
        ready.transactionVersion,
      );
      dispatch({ type: "SIGNED" });
      session()?.setItem(PENDING_TRADE_KEY, ready.requestId);
      submittedId = ready.requestId;
      const record = await submitMutation.mutateAsync({
        authorization: ready.authorization,
        signedTransactions: signed,
      });
      dispatch({ type: "SUBMITTED", record });
    } catch (error) {
      const flowError = toError(error);
      // The id is stored before submit so a lost response can still be tracked. A refusal
      // that never created a trade must not come back after refresh as a pending order.
      const lost = SUBMIT_UNSENT.has(flowError.code);
      if (!lost) session()?.removeItem(PENDING_TRADE_KEY);
      dispatch(
        lost && submittedId
          ? { type: "SUBMIT_LOST", tradeId: submittedId }
          : { type: "FAIL", error: flowError },
      );
    }
  }, [refreshMutation, signer, state, submitMutation]);

  const cancel = useCallback(() => dispatch({ type: "CANCEL" }), []);
  return { state, quote, sign, cancel, signerConnected: Boolean(signer) };
}
