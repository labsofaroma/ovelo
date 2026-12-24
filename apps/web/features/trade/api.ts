import type { z } from "zod";
import {
  quoteResponseSchema,
  refreshResponseSchema,
  tradeRecordSchema,
  type QuoteRequestBody,
  type RefreshRequestBody,
  type SubmitRequestBody,
} from "./schema";
import type { FlowError } from "./flow";

/**
 * Client fetchers for /api/v1/trade/* (zod-parsed both ways, REWRITE-PLAN §2). A non-2xx answer
 * becomes a FlowError carrying the server's user-safe `{ code, message }`, nothing else.
 */
export class TradeApiError extends Error implements FlowError {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/** The quote route may run up to 60s; the ticket must not wait past that with no answer. */
const QUOTE_TIMEOUT_MS = 70_000;
/** Status polling must fail and retry instead of leaving the ticket on confirmation forever. */
const STATUS_TIMEOUT_MS = 15_000;

async function call<S extends z.ZodType>(
  url: string,
  schema: S,
  init?: RequestInit,
): Promise<z.output<S>> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, cache: "no-store" });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    throw new TradeApiError(
      timedOut ? "TIMEOUT" : "NETWORK",
      timedOut
        ? url.includes("/trade/quote")
          ? "The quote took too long. Try again."
          : "The request took too long. Try again."
        : "The network request failed. Check your connection and try again.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body as { code?: unknown; message?: unknown } | null;
    throw new TradeApiError(
      typeof error?.code === "string" ? error.code : "INTERNAL",
      typeof error?.message === "string"
        ? error.message
        : "Something went wrong.",
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new TradeApiError(
      "INVALID_RESPONSE",
      "The server sent an unexpected answer.",
    );
  return parsed.data;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const tradeApi = {
  quote: (body: QuoteRequestBody) =>
    call("/api/v1/trade/quote", quoteResponseSchema, {
      ...json(body),
      signal: AbortSignal.timeout(QUOTE_TIMEOUT_MS),
    }),
  refresh: (body: RefreshRequestBody) =>
    call("/api/v1/trade/refresh", refreshResponseSchema, {
      ...json(body),
      signal: AbortSignal.timeout(30_000),
    }),
  submit: (body: SubmitRequestBody) =>
    call("/api/v1/trade/submit", tradeRecordSchema, json(body)),
  status: (id: string) =>
    call(`/api/v1/trade/${encodeURIComponent(id)}`, tradeRecordSchema, {
      signal: AbortSignal.timeout(STATUS_TIMEOUT_MS),
    }),
};
