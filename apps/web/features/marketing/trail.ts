"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { useLive } from "../live/store";
import type { MarketRow } from "../markets/schema";
import { isPositive, toBigInt, type Fixed } from "../shared/fixed";
import type { Candle } from "./live";

/** One observed price change, between two observations of the same token. */
export type Move = {
  id: number;
  mint: string;
  from: Fixed;
  to: Fixed;
  /** When the new price was observed (the provider answer's time). */
  at: number;
};

const MAX_MOVES = 24;
const MAX_POINTS = 400;

type Trail = {
  /** Prices observed since the page opened, by mint: they extend the charts. */
  points: Readonly<Record<string, readonly Candle[]>>;
  /** Newest first. */
  moves: readonly Move[];
};

export const useTrail = create<Trail>()(() => ({ points: {}, moves: [] }));

type LiveState = ReturnType<typeof useLive.getState>;

/** Notes what changed between two states of the live store. Nothing here is interpolated. */
export function recordMoves(
  state: Pick<LiveState, "patches">,
  previous: Pick<LiveState, "patches">,
  rendered: ReadonlyMap<string, MarketRow>,
): void {
  if (state.patches === previous.patches) return;
  const { points, moves } = useTrail.getState();
  const nextPoints = { ...points };
  const fresh: Move[] = [];
  let id = moves[0]?.id ?? 0;
  for (const patch of Object.values(state.patches)) {
    const row = rendered.get(patch.mint);
    const before = previous.patches[patch.mint] ?? row;
    if (!row || !before || patch === before) continue;
    const at = patch.priceObservedAt ? Date.parse(patch.priceObservedAt) : NaN;
    const last = before.priceObservedAt
      ? Date.parse(before.priceObservedAt)
      : 0;
    if (!isPositive(patch.price) || !Number.isFinite(at) || at < last) continue;
    nextPoints[patch.mint] = [
      ...(nextPoints[patch.mint] ?? []),
      { t: at, c: patch.price },
    ].slice(-MAX_POINTS);
    if (
      isPositive(before.price) &&
      before.price.decimals === patch.price.decimals &&
      toBigInt(before.price) !== toBigInt(patch.price)
    )
      fresh.push({
        id: ++id,
        mint: patch.mint,
        from: before.price,
        to: patch.price,
        at,
      });
  }
  useTrail.setState({
    points: nextPoints,
    moves: [...fresh.reverse(), ...moves].slice(0, MAX_MOVES),
  });
}

/** Records while the page is open. Returns the unsubscribe function. */
export function recordTrail(rows: readonly MarketRow[]): () => void {
  const rendered = new Map(rows.map((row) => [row.mint, row]));
  return useLive.subscribe((state, previous) =>
    recordMoves(state, previous, rendered),
  );
}

const NONE: readonly Candle[] = [];

/** The chart's closes, continued by every price observed since. */
export function useSeries(
  mint: string,
  candles: readonly Candle[] | undefined,
): readonly Candle[] {
  const observed = useTrail((state) => state.points[mint]) ?? NONE;
  return useMemo(() => {
    if (!candles?.length) return NONE;
    const last = candles.at(-1)!.t;
    return [...candles, ...observed.filter((point) => point.t > last)];
  }, [candles, observed]);
}

/**
 * Ends the series at the price printed beside it, so the chart and the figure are the same
 * Jupiter observation.
 */
export function endAtPrice(
  points: readonly Candle[],
  row: Pick<MarketRow, "price" | "priceObservedAt">,
): readonly Candle[] {
  if (!points.length || !isPositive(row.price)) return points;
  const observed = row.priceObservedAt ? Date.parse(row.priceObservedAt) : NaN;
  const last = points.at(-1)!;
  const t = Number.isFinite(observed) ? Math.max(observed, last.t) : last.t;
  if (
    t === last.t &&
    last.c.raw === row.price.raw &&
    last.c.decimals === row.price.decimals
  )
    return points;
  if (t > last.t) return [...points, { t, c: row.price }];
  return [...points.slice(0, -1), { t: last.t, c: row.price }];
}
