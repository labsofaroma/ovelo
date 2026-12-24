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
import { useLiveRow } from "../../../live/store";
import type { MarketRow } from "../../../markets/schema";
import { fixedFromNumber, formatUsd, type Fixed } from "../../../shared/fixed";
import type { Candle } from "../../live";
import { endAtPrice, useSeries } from "../../trail";
import { directionOf } from "./parts";
import styles from "./live.module.css";

/** TradingView Lightweight Charts notice, as the library licence asks. */
const ATTRIBUTION = "https://www.tradingview.com/";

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
export function TvChart({
  points,
  direction,
  compact = false,
  label,
}: {
  points: readonly Candle[];
  direction: "up" | "down" | "flat";
  compact?: boolean;
  label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const series = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const color = moveColor(node);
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
  }, [compact, direction]);

  useEffect(() => {
    const data = seriesOf(points);
    series.current?.setData(data);
    if (data.length) chart.current?.timeScale().fitContent();
  }, [points, direction, compact]);

  return (
    <div
      ref={host}
      className={compact ? styles.sparkFrame : styles.heroFrame}
      data-direction={direction}
      data-tv-chart={compact ? "spark" : "hero"}
      // The full chart holds TradingView's attribution link, which an `img` may not contain.
      role={compact ? "img" : "figure"}
      aria-label={label}
    />
  );
}

function TokenSeries({
  row,
  candles,
  compact,
}: {
  row: MarketRow;
  candles: readonly Candle[] | undefined;
  compact: boolean;
}) {
  const live = useLiveRow(row);
  const points = endAtPrice(useSeries(row.mint, candles), live);
  if (points.length < 2)
    return compact ? null : (
      <p className={styles.empty} role="status">
        No 24h chart for {row.symbol}.
      </p>
    );
  return (
    <TvChart
      points={points}
      direction={directionOf(live.change24h)}
      compact={compact}
      label={`${row.symbol} 24h price, TradingView`}
    />
  );
}

/** The hero card's 24h token chart. */
export function TvHeroChart({
  row,
  candles,
}: {
  row: MarketRow;
  candles: readonly Candle[] | undefined;
}) {
  return (
    <>
      <TokenSeries row={row} candles={candles} compact={false} />
      <span className={styles.source}>
        24h closes and last price: Jupiter. Chart:{" "}
        <a href={ATTRIBUTION} rel="noreferrer">
          TradingView
        </a>
        .
      </span>
    </>
  );
}

/** Compact 24h line for a Most traded row. */
export function TvSpark({
  row,
  candles,
}: {
  row: MarketRow;
  candles: readonly Candle[] | undefined;
}) {
  return <TokenSeries row={row} candles={candles} compact />;
}
