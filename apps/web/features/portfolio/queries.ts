"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { TradeApiError } from "../trade/api";
import { pnlViewSchema } from "./pnl/schema";
import { activityItemSchema, portfolioViewSchema } from "./schema";

/** TanStack Query for GET /api/v1/portfolio/:wallet (zod-parsed; errors are `{ code, message }`). */
const responseSchema = z.object({
  portfolio: portfolioViewSchema,
  activity: z.array(activityItemSchema).nullable(),
  /** M11: null when receipts are unavailable (shown as such, never as zero). */
  pnl: pnlViewSchema.nullable(),
});
export type PortfolioResponse = z.infer<typeof responseSchema>;

async function fetchPortfolio(wallet: string): Promise<PortfolioResponse> {
  const response = await fetch(
    `/api/v1/portfolio/${encodeURIComponent(wallet)}`,
    {
      cache: "no-store",
    },
  );
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body as { code?: string; message?: string } | null;
    throw new TradeApiError(
      error?.code ?? "INTERNAL",
      error?.message ?? "The portfolio could not be loaded.",
    );
  }
  return responseSchema.parse(body);
}

export function usePortfolio(wallet: string | null) {
  return useQuery({
    queryKey: ["portfolio", wallet],
    queryFn: () => fetchPortfolio(wallet!),
    enabled: Boolean(wallet),
    // A first read can arrive before the catalog snapshot. Reread soon so prices attach
    // without waiting for the usual minute refresh; stop the fast reread after that window.
    refetchInterval: (query) => {
      const pricesMissing =
        query.state.data != null &&
        query.state.data.portfolio.pricesAsOf == null;
      if (pricesMissing && query.state.dataUpdateCount < 30) return 3_000;
      return 60_000;
    },
  });
}
