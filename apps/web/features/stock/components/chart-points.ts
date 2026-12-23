import type { UTCTimestamp } from "lightweight-charts";
import type { TokenCandle } from "../../markets/chart-ranges";
import type { ClosePoint } from "../schema";
import { toBigInt } from "../../shared/fixed";
import type { PlotPoint } from "./PricePlot";

const plot = (raw: string, decimals: number) => Number(raw) / 10 ** decimals;

/** Lightweight Charts needs strictly rising times. Later prints of the same second win. */
export function tokenPlotPoints(points: readonly TokenCandle[]): PlotPoint[] {
  const out: PlotPoint[] = [];
  for (const point of points) {
    const time = Math.floor(point.t / 1_000) as UTCTimestamp;
    const value = plot(point.c.raw, point.c.decimals);
    if (!Number.isFinite(value) || value <= 0) continue;
    const prev = out.at(-1);
    if (prev && prev.time === time) out[out.length - 1] = { time, value };
    else if (!prev || time > (prev.time as number)) out.push({ time, value });
  }
  return out;
}

/** Share closes arrive as ISO timestamps. Lightweight Charts wants a calendar day. */
export function sharePlotPoints(points: readonly ClosePoint[]): PlotPoint[] {
  const out: PlotPoint[] = [];
  for (const point of points) {
    const day = point.date.slice(0, 10);
    const value = plot(point.close.raw, point.close.decimals);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(value) ||
      value <= 0
    )
      continue;
    const prev = out.at(-1);
    if (prev && prev.time === day) out[out.length - 1] = { time: day, value };
    else if (!prev || day > String(prev.time)) out.push({ time: day, value });
  }
  return out;
}

export function moveOf(
  first: { raw: string; decimals: number } | undefined,
  last: { raw: string; decimals: number } | undefined,
): "up" | "down" | "flat" {
  if (!first || !last || first.decimals !== last.decimals) return "flat";
  const delta = toBigInt(last) - toBigInt(first);
  return delta > 0n ? "up" : delta < 0n ? "down" : "flat";
}

/** Ends the series at the price printed beside it, so the chart and the figure match. */
export function endCandlesAtPrice(
  points: readonly TokenCandle[],
  price: TokenCandle["c"] | null,
  observedAt: string | null,
): readonly TokenCandle[] {
  if (!points.length || !price || BigInt(price.raw) <= 0n) return points;
  const observed = observedAt ? Date.parse(observedAt) : NaN;
  const last = points.at(-1)!;
  const t = Number.isFinite(observed) ? Math.max(observed, last.t) : last.t;
  if (
    t === last.t &&
    last.c.raw === price.raw &&
    last.c.decimals === price.decimals
  )
    return points;
  if (t > last.t) return [...points, { t, c: price }];
  return [...points.slice(0, -1), { t: last.t, c: price }];
}
