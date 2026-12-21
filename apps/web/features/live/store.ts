"use client";

import { create } from "zustand";
import type { MarketRow, Pulse } from "../markets/schema";
import type { LiveMessage, LivePatch } from "./schema";

/**
 * Live observations shared by every figure on the page. Empty until the first event, so the first
 * client render is exactly the server's HTML.
 */
type LiveState = {
  patches: Readonly<Record<string, LivePatch>>;
  /** Catalog rows of pulse movers, by symbol. */
  listings: Readonly<Record<string, MarketRow>>;
  pulse: Pulse | null;
  /** This browser's clock when the last provider answer arrived (never compared to the server's). */
  receivedAt: number | null;
  /** The server's time of that answer, to tell a new answer from a repeated one. */
  at: string | null;
  apply: (message: LiveMessage, now?: number) => void;
};

export const useLive = create<LiveState>()((set) => ({
  patches: {},
  listings: {},
  pulse: null,
  receivedAt: null,
  at: null,
  apply: (message, now = Date.now()) =>
    set((state) => ({
      patches: message.patches.length
        ? {
            ...state.patches,
            ...Object.fromEntries(message.patches.map((p) => [p.mint, p])),
          }
        : state.patches,
      listings: message.listings.length
        ? {
            ...state.listings,
            ...Object.fromEntries(message.listings.map((r) => [r.symbol, r])),
          }
        : state.listings,
      pulse: message.pulse ?? state.pulse,
      at: message.at,
      receivedAt:
        message.at !== null && message.at !== state.at ? now : state.receivedAt,
    })),
}));

/** The row with its live figures, unless the server-rendered ones are newer. */
export function withPatch(
  row: MarketRow,
  patch: LivePatch | undefined,
): MarketRow {
  if (!patch) return row;
  const rendered = row.priceObservedAt ? Date.parse(row.priceObservedAt) : 0;
  const live = patch.priceObservedAt ? Date.parse(patch.priceObservedAt) : 0;
  return live >= rendered ? { ...row, ...patch } : row;
}

export function useLiveRow(row: MarketRow): MarketRow {
  const patch = useLive((state) => state.patches[row.mint]);
  return withPatch(row, patch);
}
