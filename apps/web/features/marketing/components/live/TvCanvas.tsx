"use client";

import {
  AreaSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { fixedFromNumber, formatUsd, type Fixed } from "../../../shared/fixed";
import type { Candle } from "../../live";

const plot = (value: Fixed) => Number(value.raw) / 10 ** value.decimals;

/** Lightweight Charts needs strictly rising UTC seconds. Later prints of the same second win. */
function seriesOf(points: readonly Candle[]) {
  const out: { time: UTCTimestamp; value: number }[] = [];
  for (const point of points) {
    const time = Math.floor(point.t / 1_000) as UTCTimestamp;
    const value = plot(point.c);
    if (!Number.isFinite(value) || value <= 0) continue;
    if (out.length && out.at(-1)!.time === time)
      out[out.length - 1] = { time, value };
    else if (!out.length || time > out.at(-1)!.time) out.push({ time, value });
  }
  return out;
}

function moveColor(host: HTMLElement): string {
  return getComputedStyle(host).getPropertyValue("--move").trim() || "#a1a1a7";
}

/** Observed Jupiter closes drawn with TradingView Lightweight Charts. */
export default function TvCanvas({
  points,
  direction,
  compact = false,
}: {
  points: readonly Candle[];
  direction: "up" | "down" | "flat";
  compact?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const series = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const created = createChart(node, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "rgba(0,0,0,0)" },
        textColor: "#a1a1a7",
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
        timeVisible: true,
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
          const fixed = fixedFromNumber(price, 6);
          return fixed ? formatUsd(fixed) : "";
        },
      },
    });
    const area = created.addSeries(AreaSeries, {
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
  }, [compact]);

  // Another token or direction reuses the chart: building one costs far more than redrawing it.
  useEffect(() => {
    const color = host.current ? moveColor(host.current) : "#a1a1a7";
    series.current?.applyOptions({
      lineColor: color,
      topColor: `${color}55`,
      bottomColor: `${color}00`,
    });
  }, [compact, direction]);

  useEffect(() => {
    const data = seriesOf(points);
    series.current?.setData(data);
    if (data.length) chart.current?.timeScale().fitContent();
  }, [points, compact]);

  return <div ref={host} className="size-full" />;
}
