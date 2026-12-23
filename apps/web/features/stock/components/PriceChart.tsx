"use client";

import { useId, useMemo, useState } from "react";
import { Change, cn } from "@ovelo/ui";
import {
  changeProp,
  fixedFromNumber,
  formatPercent,
  formatSharePrice,
} from "../../shared/fixed";
import { formatDay } from "../../shared/freshness";
import { RANGES, sliceRange, summarize, type RangeId } from "../chart";
import type { ClosePoint } from "../schema";
import { sharePlotPoints } from "./chart-points";
import { PricePlot, TRADINGVIEW_HREF } from "./PricePlot";

export interface PriceChartProps {
  closes: ClosePoint[];
  symbol: string;
  /** ISO currency of the closes. Omitted or USD keeps the dollar sign. */
  currency?: string | null;
  /** Taller plot, for the main chart slot of the page. */
  tall?: boolean;
}

/**
 * Daily closes of the underlying share, observed (never smoothed, projected or animated in).
 * The range buttons are the only interaction; the summary sentence carries the same information
 * for screen readers, so the chart itself is labelled rather than interactive for assistive tech.
 */
export default function PriceChart({
  closes,
  symbol,
  currency = null,
  tall = false,
}: PriceChartProps) {
  const price = (value: (typeof closes)[number]["close"]) =>
    formatSharePrice(value, currency);
  const [range, setRange] = useState<RangeId>("6m");
  const labelId = useId();
  const days = RANGES.find((item) => item.id === range)?.days ?? 183;
  const points = useMemo(() => sliceRange(closes, days), [closes, days]);
  const summary = useMemo(() => summarize(points), [points]);
  const plot = useMemo(() => sharePlotPoints(points), [points]);

  return (
    <div className="flex flex-col gap-4">
      {summary ? (
        <div
          aria-hidden="true"
          className="flex flex-wrap items-end justify-between gap-3"
        >
          <div className="flex flex-col gap-1">
            <span className="font-display text-[2rem] leading-none tabular-nums tracking-[-0.03em] text-ink">
              {price(summary.last.close)}
            </span>
            <span className="inline-flex flex-wrap items-center gap-2 text-small text-muted">
              <Change percent={changeProp(summary.change)} />
              since the first close shown
            </span>
          </div>
          <span className="flex flex-col items-end text-small tabular-nums text-ink">
            {formatDay(summary.last.date)}
            <span className="text-caption text-muted">Daily close</span>
          </span>
        </div>
      ) : null}
      {plot.length >= 2 ? (
        <div className={cn("h-48 w-full", tall ? "md:h-80" : "md:h-56")}>
          <PricePlot
            daily
            points={plot}
            tone="accent"
            label={`${symbol} share price, TradingView`}
            formatValue={(value) => {
              const fixed = fixedFromNumber(value, 6);
              return fixed ? price(fixed) : "";
            }}
          />
        </div>
      ) : (
        <p className="text-small text-muted">
          Not enough observed closes for this range.
        </p>
      )}
      {summary ? (
        <div
          aria-hidden="true"
          className="flex justify-between text-caption tabular-nums text-muted"
        >
          <span>{formatDay(summary.first.date)}</span>
          <span>{formatDay(summary.last.date)}</span>
        </div>
      ) : null}
      <div
        role="group"
        aria-labelledby={labelId}
        className="inline-flex w-full max-w-full gap-1 self-start overflow-x-auto rounded-full border border-line bg-raised p-1 sm:w-auto"
      >
        <span id={labelId} className="sr-only">
          Chart range
        </span>
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={range === item.id}
            onClick={() => setRange(item.id)}
            className={cn(
              "focus-ring min-h-(--ovelo-control-height) flex-1 cursor-pointer rounded-full px-5 text-small font-medium transition-colors motion-fast sm:min-h-9 sm:flex-none",
              range === item.id
                ? "bg-raised-2 text-ink edge-highlight"
                : "text-muted hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {summary ? (
        <p className="text-small text-muted" aria-live="polite">
          {symbol} underlying close {price(summary.first.close)} on{" "}
          {formatDay(summary.first.date)} → {price(summary.last.close)} on{" "}
          {formatDay(summary.last.date)}
          {summary.change ? ` (${formatPercent(summary.change)})` : ""}. Range
          high {price(summary.high)}, low {price(summary.low)}.
        </p>
      ) : null}
      <p className="text-caption text-muted">
        Daily closes of the share. Chart:{" "}
        <a
          href={TRADINGVIEW_HREF}
          rel="noreferrer"
          className="underline-offset-4 hover:underline"
        >
          TradingView
        </a>
        .
      </p>
    </div>
  );
}
