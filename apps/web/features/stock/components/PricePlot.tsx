"use client";

import dynamic from "next/dynamic";
import type { Time } from "lightweight-charts";
import { useRef } from "react";
import { useSeen } from "../../shared/use-seen";

export type PlotPoint = { time: Time; value: number };
export type PlotTone = "up" | "down" | "flat" | "accent";

/** The chart library loads with the first chart in view, not with the page. */
const PlotCanvas = dynamic(() => import("./PlotCanvas"), { ssr: false });

/** Observed closes. The frame is in the page from the start, so the drawing moves nothing. */
export function PricePlot({
  label,
  ...plot
}: {
  points: readonly PlotPoint[];
  label: string;
  tone: PlotTone;
  compact?: boolean;
  /** Daily share closes use calendar dates, so the axis shows days rather than clock time. */
  daily?: boolean;
  /** Axis labels. Token and share charts print dollars; a basket index prints the index. */
  formatValue?: (price: number) => string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const seen = useSeen(frame);
  return (
    <div
      ref={frame}
      className="size-full"
      data-tv-chart={plot.compact ? "spark" : plot.daily ? "share" : "token"}
      // The full chart holds TradingView's attribution link, which an `img` may not contain.
      role={plot.compact ? "img" : "figure"}
      aria-label={label}
    >
      {seen ? <PlotCanvas {...plot} /> : null}
    </div>
  );
}

/** TradingView Lightweight Charts notice, as the library licence asks. */
export const TRADINGVIEW_HREF = "https://www.tradingview.com/";
