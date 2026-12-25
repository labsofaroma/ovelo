import type { QuoteResponse, TradeRecordView } from "./schema";

/**
 * The trade state machine shared by stock and basket trading (REWRITE-PLAN §5.3):
 *
 *   idle → quoting → review → signing → submitting → confirming → done
 *                       ↘ expired (re-quote)          ↘ (recovery after refresh)
 *   any → error;  review/expired/error/done → idle (cancel or reset)
 *
 * Pure and framework-free so every transition is unit-tested. A quote can be signed only while
 * `now < expiresAt`; the clock is checked again at the moment of signing, not just at render.
 */

export type LiveQuote = QuoteResponse;

export type FlowError = { code: string; message: string };

export type FlowState =
  | { step: "idle" }
  | { step: "quoting" }
  | { step: "review"; quote: LiveQuote }
  | { step: "expired"; quote: LiveQuote }
  | { step: "signing"; quote: LiveQuote }
  | { step: "submitting"; quote: LiveQuote }
  | { step: "confirming"; tradeId: string; record: TradeRecordView | null }
  | {
      step: "done";
      outcome: "confirmed" | "failed" | "unknown";
      record: TradeRecordView | null;
    }
  | { step: "error"; error: FlowError; quote: LiveQuote | null };

export type FlowEvent =
  | { type: "QUOTE" }
  | { type: "QUOTED"; quote: LiveQuote }
  | { type: "TICK"; now: number }
  | { type: "SIGN"; now: number }
  | { type: "SIGNED" }
  | { type: "SUBMITTED"; record: TradeRecordView }
  | { type: "SUBMIT_LOST"; tradeId: string }
  | { type: "STATUS"; record: TradeRecordView }
  | { type: "RECOVER"; tradeId: string }
  | { type: "FAIL"; error: FlowError }
  | { type: "UNTRACKED" }
  | { type: "CANCEL" };

export const initialFlow: FlowState = { step: "idle" };

const FINAL = new Set(["confirmed", "failed", "unknown"]);

function settle(record: TradeRecordView): FlowState {
  if (FINAL.has(record.status))
    return {
      step: "done",
      outcome: record.status as "confirmed" | "failed" | "unknown",
      record,
    };
  return { step: "confirming", tradeId: record.id, record };
}

export function flowReducer(state: FlowState, event: FlowEvent): FlowState {
  switch (event.type) {
    case "QUOTE":
      return state.step === "signing" ||
        state.step === "submitting" ||
        state.step === "confirming"
        ? state
        : { step: "quoting" };
    case "QUOTED":
      return state.step === "quoting"
        ? { step: "review", quote: event.quote }
        : state;
    case "TICK":
      return state.step === "review" && event.now >= state.quote.expiresAt
        ? { step: "expired", quote: state.quote }
        : state;
    case "SIGN":
      if (state.step !== "review") return state;
      if (event.now >= state.quote.expiresAt)
        return { step: "expired", quote: state.quote };
      return { step: "signing", quote: state.quote };
    case "SIGNED":
      return state.step === "signing"
        ? { step: "submitting", quote: state.quote }
        : state;
    case "SUBMITTED":
      return state.step === "submitting" ? settle(event.record) : state;
    case "SUBMIT_LOST":
      // The signed trade was sent to the server but no usable answer came back. It may still
      // land, so ask for its status instead of offering a new order.
      return state.step === "submitting"
        ? { step: "confirming", tradeId: event.tradeId, record: null }
        : state;
    case "STATUS":
      return state.step === "confirming" && state.tradeId === event.record.id
        ? settle(event.record)
        : state;
    case "RECOVER":
      return state.step === "idle"
        ? { step: "confirming", tradeId: event.tradeId, record: null }
        : state;
    case "FAIL":
      // A failure after the transactions left the wallet is not a safe retry: keep tracking.
      if (state.step === "confirming") return state;
      return {
        step: "error",
        error: event.error,
        quote: "quote" in state ? state.quote : null,
      };
    case "UNTRACKED":
      return state.step === "confirming"
        ? {
            step: "error",
            error: {
              code: "NOT_FOUND",
              message:
                "No submitted trade was found for this order; nothing was sent.",
            },
            quote: null,
          }
        : state;
    case "CANCEL":
      return state.step === "signing" ||
        state.step === "submitting" ||
        state.step === "confirming"
        ? state
        : initialFlow;
  }
}

/** Seconds since the quote (as-of age) and until expiry, for the review screen. */
export function quoteClock(quote: LiveQuote, now: number) {
  const quotedAt = Date.parse(quote.quote.quotedAt);
  return {
    ageSeconds: Math.max(0, Math.floor((now - quotedAt) / 1000)),
    remainingSeconds: Math.max(0, Math.ceil((quote.expiresAt - now) / 1000)),
  };
}

/** sessionStorage key holding the in-flight trade id, so a refresh can resume tracking. */
export const PENDING_TRADE_KEY = "ovelo.v1.pendingTrade";
