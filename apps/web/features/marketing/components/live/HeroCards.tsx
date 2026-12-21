"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useRef } from "react";
import { LiveFeed } from "../../../live/components/LiveFeed";
import { LiveStatus } from "../../../live/components/LiveStatus";
import { MAX_LIVE_MINTS } from "../../../live/schema";
import { useLive, useLiveRow, withPatch } from "../../../live/store";
import type { MarketRow } from "../../../markets/schema";
import { formatBps, formatCompactUsd } from "../../../shared/fixed";
import { routes } from "../../../shared/routes";
import {
  basketChange,
  CHIP_SYMBOLS,
  HERO_SIZE,
  type LandingCharts,
  type LandingMarket,
} from "../../live";
import { recordTrail, useSeries } from "../../trail";
import { LineChart } from "./LineChart";
import {
  Change,
  directionOf,
  Logo,
  Percent,
  Price,
  SnapshotTime,
  useRotation,
} from "./parts";
import { Roll } from "./Roll";
import styles from "./live.module.css";

export type MarketPromise = Promise<LandingMarket | null>;
export type ChartsPromise = Promise<LandingCharts>;

const CHIP_CLASS = [
  "lp-float-a lp-s20",
  "lp-float-b lp-s25",
  "lp-float-c lp-s28",
  "lp-float-d lp-s33",
];

/** Opens the one live stream the whole page reads, and records what it says. */
export function LandingFeed({ market }: { market: MarketPromise }) {
  const data = use(market);
  const rows = data?.rows;
  useEffect(() => (rows ? recordTrail(rows) : undefined), [rows]);
  return rows ? (
    <LiveFeed
      mints={rows.slice(0, MAX_LIVE_MINTS).map((row) => row.mint)}
      pulse
    />
  ) : null;
}

const REFRESH_MS = 30_000;
const REFRESHES = 4;

/** Asks the server again, a few times, while the market or charts of the board are missing. */
export function ChartsRefresh({
  market,
  charts,
}: {
  market: MarketPromise;
  charts: ChartsPromise;
}) {
  const data = use(market);
  const held = use(charts);
  const missing = !data || data.board.some((mint) => !held[mint]);
  const router = useRouter();
  const tries = useRef(0);
  useEffect(() => {
    if (!missing || tries.current >= REFRESHES) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (++tries.current >= REFRESHES) clearInterval(timer);
      router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [missing, router]);
  return null;
}

/** The floating stock chips, each with its token's price and 24h change. */
export function HeroChips({ market }: { market: MarketPromise }) {
  const data = use(market);
  return CHIP_SYMBOLS.map((symbol, i) => {
    const row = data?.rows.find((r) => r.symbol === symbol);
    return row ? (
      <Link
        key={symbol}
        href={routes.stock(symbol)}
        className={`lp-ticker ${CHIP_CLASS[i]} ${styles.chip}`}
      >
        <Logo row={row} className="rounded-full!" />
        <span>
          <span className={styles.chipName}>{symbol}</span>
          <span className={styles.chipFigures}>
            <Price row={row} /> <Change row={row} />
          </span>
        </span>
      </Link>
    ) : null;
  });
}

export function HeroCards({
  market,
  charts,
}: {
  market: MarketPromise;
  charts: ChartsPromise;
}) {
  const data = use(market);
  const rows = data?.board
    .slice(0, HERO_SIZE)
    .flatMap((mint) => data.rows.find((r) => r.mint === mint) ?? []);
  if (!data || !rows?.length)
    return (
      <article className={`lp-main-card lp-s56 ${styles.heroCard}`}>
        <p className={styles.empty} role="status">
          Market data is unavailable right now. No figures are shown until it is
          back.
        </p>
      </article>
    );
  return (
    <>
      <BasketCard data={data} />
      <BreadthCard data={data} />
      <TokenCard data={data} rows={rows} charts={charts} />
    </>
  );
}

function TokenCard({
  data,
  rows,
  charts,
}: {
  data: LandingMarket;
  rows: readonly MarketRow[];
  charts: ChartsPromise;
}) {
  const turn = useRotation(rows.length, 7_000);
  const row = rows[turn.index]!;
  const Icon = turn.playing ? Pause : Play;
  return (
    <article
      className={`lp-main-card lp-s56 ${styles.heroCard}`}
      aria-label="Most traded tokens, live"
      {...turn.hold}
    >
      <TokenHead row={row} asOf={data.asOf} />
      <div className={styles.heroChart}>
        <Suspense fallback={<div className={styles.chartWait} />}>
          <TokenChart key={row.mint} row={row} charts={charts} />
        </Suspense>
      </div>
      <TokenFigures row={row} />
      <div className={styles.picker}>
        {rows.map((r, i) => (
          <button
            key={r.mint}
            type="button"
            aria-pressed={i === turn.index}
            onClick={() => turn.pick(i)}
          >
            {r.symbol}
          </button>
        ))}
        <button
          type="button"
          className={styles.pause}
          onClick={turn.toggle}
          aria-label={turn.playing ? "Pause rotation" : "Play rotation"}
        >
          <Icon size={13} aria-hidden />
        </button>
      </div>
    </article>
  );
}

function TokenHead({ row, asOf }: { row: MarketRow; asOf: string }) {
  return (
    <div className={styles.heroHead}>
      <Logo row={row} />
      <div className={styles.heroName}>
        <Link href={routes.stock(row.symbol)}>{row.symbol}</Link>
        <LiveStatus />
        <SnapshotTime asOf={asOf} />
      </div>
      <div className={styles.heroPrice}>
        <strong>
          <Price row={row} />
        </strong>
        <span>
          <Change row={row} /> 24h
        </span>
      </div>
    </div>
  );
}

function TokenChart({
  row,
  charts,
}: {
  row: MarketRow;
  charts: ChartsPromise;
}) {
  const points = useSeries(row.mint, use(charts)[row.mint]);
  const { change24h } = useLiveRow(row);
  return points.length ? (
    <>
      <LineChart
        points={points}
        direction={directionOf(change24h)}
        label={`${row.symbol} token price over the last 24 hours`}
        explore
        live
      />
      <span className={styles.source}>
        24h · 15-minute closes from GeckoTerminal, then live prices from Jupiter
      </span>
    </>
  ) : (
    <p className={styles.empty}>No 24h chart available for {row.symbol}</p>
  );
}

function TokenFigures({ row }: { row: MarketRow }) {
  const live = useLiveRow(row);
  return (
    <dl className={styles.heroFigures}>
      {(
        [
          ["24h volume", live.volume24h],
          ["Market cap", live.marketCap],
          ["Liquidity", live.liquidity],
        ] as const
      ).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value ? <Roll text={formatCompactUsd(value)} /> : "Not observed"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BasketCard({ data }: { data: LandingMarket }) {
  const { index, hold } = useRotation(data.baskets.length, 9_000);
  const patches = useLive((state) => state.patches);
  const basket = data.baskets[index];
  if (!basket) return null;
  const rows = new Map(
    data.rows.map((row) => [row.mint, withPatch(row, patches[row.mint])]),
  );
  const legs = [...basket.members].sort((a, b) => b.weightBps - a.weightBps);
  return (
    <>
      <div
        className="lp-side-card lp-side-back lp-side-lb lp-from-left lp-s47"
        aria-hidden="true"
      ></div>
      <article
        className={`lp-side-card lp-side-l lp-from-left lp-s48 ${styles.sideCard}`}
        aria-label={`Basket: ${basket.name}`}
        {...hold}
      >
        <span className={styles.sideLabel}>Basket · {basket.ticker}</span>
        <Link className={styles.sideTitle} href={routes.basket(basket.id)}>
          {basket.name}
        </Link>
        <span className={styles.sideFigure}>
          <Percent value={basketChange(basket, rows)} />
        </span>
        <span className={styles.note}>
          24h, {legs.length} tokens at their weights
        </span>
        <span className={styles.weights} aria-hidden="true">
          {legs.map((leg) => (
            <span key={leg.mint} style={{ flexGrow: leg.weightBps }} />
          ))}
        </span>
        <span className={styles.note}>
          {legs
            .slice(0, 2)
            .map((leg) => `${leg.symbol} ${formatBps(leg.weightBps)}`)
            .join(" · ")}
        </span>
      </article>
    </>
  );
}

function BreadthCard({ data }: { data: LandingMarket }) {
  const pulse = useLive((state) => state.pulse) ?? data.pulse;
  return (
    <>
      <div
        className="lp-side-card lp-side-back lp-side-rb lp-from-right lp-s54"
        aria-hidden="true"
      ></div>
      <article
        className={`lp-side-card lp-side-r lp-from-right lp-s55 ${styles.sideCard}`}
        aria-label="Market breadth"
      >
        <span className={styles.sideLabel}>Tokenized stocks</span>
        <span className={styles.sideTitle}>24h volume on Solana</span>
        <span className={styles.sideFigure}>
          {pulse.volume24h ? (
            <Roll text={formatCompactUsd(pulse.volume24h)} />
          ) : (
            "Not observed"
          )}
        </span>
        <span className={styles.note}>
          across {pulse.volumeCoveredAssets} listings
        </span>
        <span className={styles.breadth} aria-hidden="true">
          <span style={{ flexGrow: pulse.advancing }} />
          <span style={{ flexGrow: pulse.unchanged }} />
          <span style={{ flexGrow: pulse.declining }} />
        </span>
        <span className={styles.note}>
          <Roll text={String(pulse.advancing)} /> rising ·{" "}
          <Roll text={String(pulse.declining)} /> falling
        </span>
      </article>
    </>
  );
}
