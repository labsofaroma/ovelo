"use client";

import { Skeleton, cn } from "@ovelo/ui";
import { useEffect, useMemo, useState } from "react";
import { useLiveRow } from "../../live/store";
import {
  CHART_RANGE_IDS,
  CHART_RANGES,
  MIN_CHART_CLOSES,
  tokenCandleSchema,
  type ChartRangeId,
  type TokenCandle,
} from "../../markets/chart-ranges";
import type { MarketRow } from "../../markets/schema";
import { endCandlesAtPrice, moveOf, tokenPlotPoints } from "./chart-points";
import { PricePlot, TRADINGVIEW_HREF } from "./PricePlot";

const candlesResponse = tokenCandleSchema.array();

/**
 * Token chart drawn in the browser from Jupiter closes. Range changes ask Ovelo's server;
 * the browser does not call the chart provider.
 */
export function TokenChart({
  row,
  candles,
}: {
  row: MarketRow;
  candles: readonly TokenCandle[];
}) {
  const live = useLiveRow(row);
  const [range, setRange] = useState<ChartRangeId>("1d");
  const [series, setSeries] = useState<readonly TokenCandle[]>(candles);
  const [status, setStatus] = useState<"ready" | "loading" | "unavailable">(
    candles.length >= MIN_CHART_CLOSES ? "ready" : "unavailable",
  );

  useEffect(() => {
    setSeries(candles);
    setRange("1d");
    setStatus(candles.length >= MIN_CHART_CLOSES ? "ready" : "unavailable");
    // A new mint is a new chart. The candle array is the first paint of that mint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.mint]);

  useEffect(() => {
    if (range === "1d") {
      setSeries(candles);
      setStatus(candles.length >= MIN_CHART_CLOSES ? "ready" : "unavailable");
      return;
    }
    const controller = new AbortController();
    setStatus("loading");
    void fetch(
      `/api/v1/charts?mint=${encodeURIComponent(row.mint)}&range=${range}`,
      { signal: controller.signal },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("chart");
        const body = (await response.json()) as { candles?: unknown };
        const next = candlesResponse.parse(body.candles ?? []);
        if (controller.signal.aborted) return;
        setSeries(next);
        setStatus(next.length >= MIN_CHART_CLOSES ? "ready" : "unavailable");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setSeries([]);
        setStatus("unavailable");
      });
    return () => controller.abort();
    // Range changes fetch that window. The 1D series stays the one the page rendered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, row.mint]);

  const points = useMemo(
    () =>
      tokenPlotPoints(
        endCandlesAtPrice(series, live.price, live.priceObservedAt),
      ),
    [live.price, live.priceObservedAt, series],
  );

  const spec = CHART_RANGES[range];
  const tone = moveOf(series[0]?.c, series.at(-1)?.c);

  return (
    <section
      aria-label={`${row.symbol} token chart`}
      data-tour="chart"
      className="flex min-w-0 flex-col rounded-panel border border-line bg-surface p-3 edge-highlight md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small font-medium text-ink">Token chart</p>
        <div
          role="group"
          aria-label="Chart range"
          className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-raised p-1"
        >
          {CHART_RANGE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={range === id}
              onClick={() => setRange(id)}
              className={cn(
                "focus-ring min-h-9 cursor-pointer rounded-full px-3 text-small font-medium transition-colors motion-fast",
                range === id
                  ? "bg-raised-2 text-ink edge-highlight"
                  : "text-muted hover:text-ink",
              )}
            >
              {CHART_RANGES[id].label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-3 h-[26rem] md:h-[30rem]">
        {status === "loading" ? (
          <Skeleton className="absolute inset-0 size-full rounded-tile" />
        ) : status === "ready" && points.length >= MIN_CHART_CLOSES ? (
          <PricePlot
            points={points}
            tone={tone}
            label={`${row.symbol} ${spec.label} price, TradingView`}
          />
        ) : (
          <p
            className="grid h-full place-items-center px-6 text-center text-small text-muted"
            role="status"
          >
            No {spec.label} chart for {row.symbol}.
          </p>
        )}
      </div>
      <p className="px-1 pt-3 text-caption text-muted">
        {spec.closes} and last price: Jupiter. Chart:{" "}
        <a
          href={TRADINGVIEW_HREF}
          rel="noreferrer"
          className="underline-offset-4 hover:underline"
        >
          TradingView
        </a>
        . The line ends at the token price shown above.
      </p>
    </section>
  );
}
