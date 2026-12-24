"use client";

import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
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

/** Rows changed in one go. More would hold the main thread long enough to feel on a phone. */
const SLICE = 10;
const waiting = new Map<string, LivePatch>();
let next: ReturnType<typeof setTimeout> | null = null;

function takeSlice(): LivePatch[] {
  const slice = [...waiting.values()].slice(0, SLICE);
  for (const patch of slice) waiting.delete(patch.mint);
  return slice;
}

function applyNext(): void {
  next = null;
  const { apply, at } = useLive.getState();
  apply({ at, pulse: null, listings: [], patches: takeSlice() });
  if (waiting.size) next = setTimeout(applyNext, 0);
}

/**
 * Applies one event of the stream, a few rows per task, so the page can answer a tap in between.
 * A newer figure replaces one that is still waiting.
 */
export function deliver(message: LiveMessage): void {
  for (const patch of message.patches) waiting.set(patch.mint, patch);
  useLive.getState().apply({
    ...message,
    patches: !message.pulse && waiting.size <= SLICE ? takeSlice() : [],
  });
  if (waiting.size && next === null) next = setTimeout(applyNext, 0);
}

/** The row with its live figures, unless the server-rendered ones are newer. */
export function withPatch(
  row: MarketRow,
  patch: LivePatch | undefined,
): MarketRow {
  return patch && isNewer(row, patch) ? { ...row, ...patch } : row;
}

function isNewer(row: MarketRow, patch: LivePatch): boolean {
  const rendered = row.priceObservedAt ? Date.parse(row.priceObservedAt) : 0;
  const live = patch.priceObservedAt ? Date.parse(patch.priceObservedAt) : 0;
  return live >= rendered;
}

export function useLiveRow(row: MarketRow): MarketRow {
  const patch = useLive((state) => state.patches[row.mint]);
  return withPatch(row, patch);
}

/** One live figure of a row. Its component renders again only when that figure changes. */
export function useLiveField<K extends keyof LivePatch>(
  row: MarketRow,
  field: K,
): LivePatch[K] {
  return useLive(
    useShallow((state): LivePatch[K] => {
      const patch = state.patches[row.mint];
      return (patch && isNewer(row, patch) ? patch : row)[field];
    }),
  );
}
