"use client";

import {
  AreaSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { fixedFromNumber, formatUsd } from "../../shared/fixed";

export type PlotPoint = { time: Time; value: number };
export type PlotTone = "up" | "down" | "flat" | "accent";

const TONE_VAR: Record<PlotTone, string> = {
  up: "--ovelo-up",
  down: "--ovelo-down",
  flat: "--ovelo-muted",
  accent: "--ovelo-accent",
};

function toneColor(host: HTMLElement, tone: PlotTone): string {
  return (
    getComputedStyle(host).getPropertyValue(TONE_VAR[tone]).trim() || "#a1a1a7"
  );
}

function mutedColor(host: HTMLElement): string {
  return (
    getComputedStyle(host).getPropertyValue("--ovelo-muted").trim() || "#a1a1a7"
  );
}

/** Observed closes drawn with TradingView Lightweight Charts. */
export function PricePlot({
  points,
  label,
  tone,
  compact = false,
  daily = false,
  formatValue,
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
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const series = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const color = toneColor(node, tone);
    const created = createChart(node, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "rgba(0,0,0,0)" },
        textColor: mutedColor(node),
        fontSize: compact ? 10 : 11,
        attributionLogo: !compact,
      },
      grid: {
        vertLines: { visible: !compact, color: "rgba(255,255,255,0.04)" },
        horzLines: { visible: !compact, color: "rgba(255,255,255,0.04)" },
      },
      rightPriceScale: {
        visible: !compact,
        borderVisible: false,
        scaleMargins: { top: 0.12, bottom: 0.08 },
      },
      leftPriceScale: { visible: false },
      timeScale: {
        visible: !compact,
        borderVisible: false,
        timeVisible: !daily,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: { visible: !compact, labelVisible: !compact },
        horzLine: { visible: !compact, labelVisible: !compact },
      },
      handleScroll: !compact,
      handleScale: !compact,
      localization: {
        priceFormatter: (price: number) => {
          if (formatValue) return formatValue(price);
          const fixed = fixedFromNumber(price, 6);
          return fixed ? formatUsd(fixed) : "";
        },
      },
    });
    const area = created.addSeries(AreaSeries, {
      lineColor: color,
      topColor: `${color}55`,
      bottomColor: `${color}00`,
      lineWidth: compact ? 1 : 2,
      priceLineVisible: !compact,
      lastValueVisible: !compact,
      crosshairMarkerVisible: !compact,
    });
    chart.current = created;
    series.current = area;
    return () => {
      created.remove();
      chart.current = null;
      series.current = null;
    };
  }, [compact, daily, formatValue, tone]);

  useEffect(() => {
    try {
      series.current?.setData([...points]);
      if (points.length) chart.current?.timeScale().fitContent();
    } catch {
      series.current?.setData([]);
    }
  }, [points, compact, daily, formatValue, tone]);

  return (
    <div
      ref={host}
      className="size-full"
      data-tv-chart={compact ? "spark" : daily ? "share" : "token"}
      // The full chart holds TradingView's attribution link, which an `img` may not contain.
      role={compact ? "img" : "figure"}
      aria-label={label}
    />
  );
}

/** TradingView Lightweight Charts notice, as the library licence asks. */
export const TRADINGVIEW_HREF = "https://www.tradingview.com/";
