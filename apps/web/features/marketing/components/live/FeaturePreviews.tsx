"use client";

import { use } from "react";
import { useLive, withPatch } from "../../../live/store";
import {
  formatBps,
  formatUnitsText,
  formatUsd,
  toBigInt,
  type Fixed,
} from "../../../shared/fixed";
import { formatDay } from "../../../shared/freshness";
import { summarize } from "../../../stock/chart";
import { sharePlotPoints } from "../../../stock/components/chart-points";
import { PricePlot } from "../../../stock/components/PricePlot";
import { basketChange, type LandingResearch } from "../../live";
import type { MarketPromise } from "./HeroCards";
import { directionOf, Logo, Percent, Price, useRotation } from "./parts";
import styles from "./live.module.css";

/** The "Stock research" picture: a year of real daily closes and its technicals. */
export function ResearchPreview({
  research,
}: {
  research: Promise<LandingResearch | null>;
}) {
  const data = use(research);
  const summary = data ? summarize(data.closes) : null;
  if (!data || !summary)
    return (
      <div className={styles.preview}>
        <p className={styles.empty}>Share history is unavailable right now</p>
      </div>
    );
  const plot = sharePlotPoints(data.closes);
  return (
    <div className={styles.preview}>
      <div className={styles.previewHead}>
        <strong>{data.underlyingSymbol} share</strong>
        <span>{formatUsd(summary.last.close)}</span>
      </div>
      <span className={styles.note}>
        Daily closes, {formatDay(summary.first.date)} to{" "}
        {formatDay(summary.last.date)} · <Percent value={summary.change} />
      </span>
      <div className={styles.previewChart}>
        {plot.length >= 2 ? (
          <PricePlot
            daily
            points={plot}
            tone={directionOf(summary.change)}
            label={`${data.underlyingSymbol} share price, TradingView`}
          />
        ) : (
          <p className={styles.empty}>Share history is unavailable right now</p>
        )}
      </div>
      <dl className={styles.previewFigures}>
        {data.low52w && data.high52w ? (
          <Range
            label="52-week range"
            low={data.low52w}
            high={data.high52w}
            last={summary.last.close}
          />
        ) : (
          <Range
            label="Range of closes"
            low={summary.low}
            high={summary.high}
            last={summary.last.close}
          />
        )}
        {data.rsi14 ? (
          <div>
            <dt>RSI, 14 days</dt>
            <dd>{formatUnitsText(data.rsi14, 1)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function Range({
  label,
  low,
  high,
  last,
}: {
  label: string;
  low: Fixed;
  high: Fixed;
  last: Fixed;
}) {
  const [a, b, c] = [low, high, last].map((v) => Number(toBigInt(v))) as [
    number,
    number,
    number,
  ];
  const at = b > a ? Math.min(Math.max((c - a) / (b - a), 0), 1) * 100 : 50;
  return (
    <div className={styles.range}>
      <dt>{label}</dt>
      <dd>
        {formatUsd(low)}
        <span aria-hidden="true">
          <span style={{ left: `${at}%` }} />
        </span>
        {formatUsd(high)}
      </dd>
    </div>
  );
}

const LEGS_SHOWN = 4;

/** The "Baskets" picture: a published basket, its weights and its tokens' live prices. */
export function BasketPreview({ market }: { market: MarketPromise }) {
  const data = use(market);
  const { index, hold } = useRotation(data?.baskets.length ?? 0, 9_000);
  const patches = useLive((state) => state.patches);
  const basket = data?.baskets[index];
  if (!data || !basket)
    return (
      <div className={styles.preview}>
        <p className={styles.empty}>Baskets are unavailable right now</p>
      </div>
    );
  const rows = new Map(
    data.rows.map((row) => [row.mint, withPatch(row, patches[row.mint])]),
  );
  const legs = [...basket.members].sort((a, b) => b.weightBps - a.weightBps);
  const top = legs[0]!.weightBps;
  return (
    <div className={styles.preview} {...hold}>
      <div className={styles.previewHead}>
        <strong>{basket.name}</strong>
        <Percent value={basketChange(basket, rows)} />
      </div>
      <span className={styles.note}>
        {legs.length} tokens · 24h change at the published weights
      </span>
      <ul className={styles.legs}>
        {legs.slice(0, LEGS_SHOWN).map((leg) => {
          const row = rows.get(leg.mint)!;
          return (
            <li key={leg.mint}>
              <Logo row={row} className="size-6! rounded-full!" />
              <strong>{leg.symbol}</strong>
              <Price row={row} />
              <span>{formatBps(leg.weightBps)}</span>
              <span className={styles.legBar} aria-hidden="true">
                <span style={{ width: `${(leg.weightBps / top) * 100}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
