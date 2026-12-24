"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { TradeApiError, tradeApi } from "./api";
import type { QuoteRequestBody, SubmitRequestBody } from "./schema";

/** TanStack Query v5 server state for trading (REWRITE-PLAN §3). */
export const tradeKeys = {
  status: (id: string) => ["trade", "status", id] as const,
  prices: (mints: readonly string[]) => ["prices", ...mints] as const,
};

export function useQuoteMutation() {
  return useMutation({
    mutationFn: (body: QuoteRequestBody) => tradeApi.quote(body),
    retry: false,
  });
}

export function useRefreshMutation() {
  return useMutation({
    mutationFn: (body: { authorization: string }) => tradeApi.refresh(body),
    retry: false,
  });
}

export function useSubmitMutation() {
  return useMutation({
    mutationFn: (body: SubmitRequestBody) => tradeApi.submit(body),
    // Never retried automatically: the server is idempotent, but the user must see the outcome.
    retry: false,
  });
}

const missingTrade = (error: unknown) =>
  error instanceof TradeApiError && error.code === "NOT_FOUND";

const FINAL = new Set(["confirmed", "failed", "unknown"]);

/** Polls a submitted trade until it is final (confirmed, failed, or unknown). */
export function useTradeStatus(id: string | null) {
  return useQuery({
    queryKey: tradeKeys.status(id ?? "none"),
    queryFn: () => tradeApi.status(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      if (missingTrade(query.state.error)) return false;
      const status = query.state.data?.status;
      return status && FINAL.has(status) ? false : 2_000;
    },
    // A missing id was never stored. Retrying it only keeps the ticket on "pending".
    retry: (failureCount, error) => !missingTrade(error) && failureCount < 3,
  });
}
