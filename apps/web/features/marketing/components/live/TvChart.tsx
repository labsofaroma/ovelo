"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef } from "react";
import { useLiveField } from "../../../live/store";
import type { MarketRow } from "../../../markets/schema";
import type { Candle } from "../../live";
import { useSeen } from "../../../shared/use-seen";
import { endAtPrice, useSeries } from "../../trail";
import { directionOf } from "./parts";
import styles from "./live.module.css";

/** The chart library loads with the first chart in view, not with the page. */
const TvCanvas = dynamic(() => import("./TvCanvas"), { ssr: false });

/** TradingView Lightweight Charts notice, as the library licence asks. */
const ATTRIBUTION = "https://www.tradingview.com/";

/** The frame is in the page from the start, so a chart that arrives later moves nothing. */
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
  const frame = useRef<HTMLDivElement>(null);
  const seen = useSeen(frame);
  return (
    <div
      ref={frame}
      className={compact ? styles.sparkFrame : styles.heroFrame}
      data-direction={direction}
      data-tv-chart={compact ? "spark" : "hero"}
      // The full chart holds TradingView's attribution link, which an `img` may not contain.
      role={compact ? "img" : "figure"}
      aria-label={label}
    >
      {seen ? (
        <TvCanvas points={points} direction={direction} compact={compact} />
      ) : null}
    </div>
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
  const price = useLiveField(row, "price");
  const priceObservedAt = useLiveField(row, "priceObservedAt");
  const change24h = useLiveField(row, "change24h");
  const series = useSeries(row.mint, candles);
  const points = useMemo(
    () => endAtPrice(series, { price, priceObservedAt }),
    [series, price, priceObservedAt],
  );
  if (points.length < 2)
    return compact ? null : (
      <p className={styles.empty} role="status">
        No 24h chart for {row.symbol}.
      </p>
    );
  return (
    <TvChart
      points={points}
      direction={directionOf(change24h)}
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
