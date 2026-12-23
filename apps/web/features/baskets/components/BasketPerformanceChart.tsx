"use client";

import { useMemo } from "react";
import { sharePlotPoints } from "../../stock/components/chart-points";
import { PricePlot, TRADINGVIEW_HREF } from "../../stock/components/PricePlot";
import type { ClosePoint } from "../../stock/schema";

const indexLabel = (value: number) =>
  Number.isFinite(value) ? value.toFixed(2) : "";

/** Hypothetical basket index, drawn with TradingView. The series starts at 100. */
export function BasketPerformanceChart({
  series,
  tone,
  label,
}: {
  series: readonly ClosePoint[];
  tone: "up" | "down" | "flat";
  label: string;
}) {
  const plot = useMemo(() => sharePlotPoints(series), [series]);
  if (plot.length < 2) return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="h-40 w-full md:h-52">
        <PricePlot
          daily
          points={plot}
          tone={tone}
          label={label}
          formatValue={indexLabel}
        />
      </div>
      <p className="text-caption text-muted">
        Index starts at 100. Chart:{" "}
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
