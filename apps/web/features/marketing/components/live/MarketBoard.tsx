"use client";

import Link from "next/link";
import { memo, use } from "react";
import { useShallow } from "zustand/react/shallow";
import { LiveStatus } from "../../../live/components/LiveStatus";
import { useLive, useLiveField, withPatch } from "../../../live/store";
import type { MarketRow, Pulse } from "../../../markets/schema";
import { usSession } from "../../../markets/session";
import {
  formatCompactUsd,
  formatPercent,
  formatUsd,
  toBigInt,
} from "../../../shared/fixed";
import { routes } from "../../../shared/routes";
import {
  mostTraded,
  shareGap,
  type LandingCharts,
  type LandingMarket,
} from "../../live";
import { useTrail } from "../../trail";
import type { ChartsPromise, MarketPromise } from "./HeroCards";
import { TvSpark } from "./TvChart";
import {
  Change,
  directionOf,
  Logo,
  Percent,
  Price,
  SnapshotTime,
  useNow,
} from "./parts";
import { Roll } from "./Roll";
import styles from "./live.module.css";

/** The live market section: totals, the most traded tokens, the US session, moves and gaps. */
export function MarketBoard({
  market,
  charts,
}: {
  market: MarketPromise;
  charts: ChartsPromise;
}) {
  const data = use(market);
  const series = use(charts);
  if (!data)
    return (
      <p className={styles.unavailable}>
        Market data is unavailable right now. No figures are shown until it is
        back.
      </p>
    );
  const byMint = new Map(data.rows.map((row) => [row.mint, row]));
  return (
    <div className={styles.board}>
      <Totals initial={data.pulse} />
      <div className={`${styles.panel} ${styles.wide}`}>
        <div className={styles.panelHead}>
          <h3>Most traded</h3>
          <span>
            <LiveStatus />
            <SnapshotTime asOf={data.asOf} />
          </span>
        </div>
        <ul className={styles.rows}>
          <BoardRows rows={data.rows} charts={series} />
        </ul>
        <p className={styles.note}>
          Prices, volume, 24h change and 24h closes: Jupiter. Charts:{" "}
          <a href="https://www.tradingview.com/" rel="noreferrer">
            TradingView
          </a>
          .
        </p>
      </div>
      <div className={styles.stack}>
        <SessionPanel />
        <MovesPanel rows={byMint} />
      </div>
      <GapPanel rows={data.rows} />
      <MoversPanel data={data} />
    </div>
  );
}

function Totals({ initial }: { initial: Pulse }) {
  const pulse = useLive((state) => state.pulse) ?? initial;
  const totals = [
    [
      "24h volume",
      pulse.volume24h ? formatCompactUsd(pulse.volume24h) : "Not observed",
    ],
    ["Tokens with a price", `${pulse.pricedAssets} / ${pulse.totalAssets}`],
    ["Rising, 24h", String(pulse.advancing)],
    ["Falling, 24h", String(pulse.declining)],
  ] as const;
  return (
    <dl className={styles.totals}>
      {totals.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <Roll text={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Ranked by live volume, so the order moves with the market. */
function BoardRows({
  rows,
  charts,
}: {
  rows: readonly MarketRow[];
  charts: LandingCharts;
}) {
  const listings = useLive((state) => state.listings);
  // The stream's own movers too: a partial snapshot may have had no price for them.
  const all = new Map(
    [...Object.values(listings), ...rows].map((row) => [row.mint, row]),
  );
  const order = useLive(
    useShallow((state) =>
      mostTraded(
        [...all.values()].map((row) => withPatch(row, state.patches[row.mint])),
      ).map((row) => row.mint),
    ),
  );
  return order.map((mint) => (
    <BoardRow key={mint} row={all.get(mint)!} candles={charts[mint]} />
  ));
}

const BoardRow = memo(function BoardRow({
  row,
  candles,
}: {
  row: MarketRow;
  candles: LandingCharts[string] | undefined;
}) {
  const volume24h = useLiveField(row, "volume24h");
  return (
    <li className={styles.boardRow}>
      <Link href={routes.stock(row.symbol)}>
        <Logo row={row} />
        <span className={styles.rowName}>
          <strong>{row.symbol}</strong>
          <span>{row.name}</span>
        </span>
        <span className={styles.rowSpark} aria-hidden="true" />
        <span className={styles.rowVolume}>
          {volume24h ? <Roll text={formatCompactUsd(volume24h)} /> : "n/a"}
          <span>24h vol</span>
        </span>
        <span className={styles.rowPrice}>
          <Price row={row} />
          <Change row={row} />
        </span>
      </Link>
      <span className={styles.rowChart}>
        <TvSpark row={row} candles={candles} />
      </span>
    </li>
  );
});

const DAY_MINUTES = 24 * 60;
const pad = (n: number) => String(n).padStart(2, "0");

function SessionPanel() {
  const now = useNow(1_000);
  const session = now === null ? null : usSession(now);
  const hours = session?.hours;
  const state =
    session === null || session.open === null
      ? "US stock market"
      : session.open
        ? "US market open"
        : "US market closed";
  return (
    <div className={styles.panel}>
      <div className={styles.panelHead}>
        <h3 data-open={session?.open ?? undefined} className={styles.session}>
          {state}
        </h3>
        <span className={styles.clock}>
          {session ? `NY ${session.clock}` : "NY --:--:--"}
        </span>
      </div>
      <div className={styles.day} aria-hidden="true">
        {hours ? (
          <span
            className={styles.dayOpen}
            style={{
              left: `${(hours.open / DAY_MINUTES) * 100}%`,
              width: `${((hours.close - hours.open) / DAY_MINUTES) * 100}%`,
            }}
          />
        ) : null}
        {session ? (
          <span
            className={styles.dayNow}
            style={{ left: `${(session.minute / DAY_MINUTES) * 100}%` }}
          />
        ) : null}
      </div>
      <p className={styles.note}>
        {hours
          ? `Shares trade 09:30 to ${pad(Math.floor(hours.close / 60))}:${pad(hours.close % 60)} today. `
          : session?.open === false
            ? "No share trading today. "
            : ""}
        Tokens trade around the clock.
      </p>
    </div>
  );
}

const MOVES_SHOWN = 6;

function MovesPanel({ rows }: { rows: ReadonlyMap<string, MarketRow> }) {
  const moves = useTrail((state) => state.moves);
  const now = useNow(1_000);
  return (
    <div className={`${styles.panel} ${styles.moves}`}>
      <div className={styles.panelHead}>
        <h3>Price changes</h3>
        <span className={styles.note}>as Jupiter reports them</span>
      </div>
      {moves.length ? (
        <ul>
          {moves.slice(0, MOVES_SHOWN).map((move) => {
            const row = rows.get(move.mint);
            const up = toBigInt(move.to) > toBigInt(move.from);
            const age =
              now === null ? 0 : Math.max(0, Math.floor((now - move.at) / 1e3));
            return row ? (
              <li key={move.id} data-direction={up ? "up" : "down"}>
                <Logo row={row} className="size-6! rounded-full!" />
                <strong>{row.symbol}</strong>
                <span className={styles.moveFrom}>{formatUsd(move.from)}</span>
                <span className={styles.moveTo}>
                  <span aria-hidden="true">{up ? "▲" : "▼"}</span>
                  <span className="sr-only">
                    {up ? "up to" : "down to"}
                  </span>{" "}
                  {formatUsd(move.to)}
                </span>
                <span className={styles.moveAge}>
                  {age < 60 ? `${age}s` : `${Math.floor(age / 60)}m`}
                </span>
              </li>
            ) : null;
          })}
        </ul>
      ) : (
        <p className={styles.note}>Waiting for the next price change.</p>
      )}
    </div>
  );
}

const GAPS_SHOWN = 5;
/** The scale's half-width in percent. A larger gap sits at its end; the figure is always exact. */
const GAP_SCALE = 1;

function GapPanel({ rows }: { rows: readonly MarketRow[] }) {
  const listed = useLive(
    useShallow((state) =>
      rows
        .filter((row) => shareGap(withPatch(row, state.patches[row.mint])))
        .slice(0, GAPS_SHOWN),
    ),
  );
  return (
    <div className={`${styles.panel} ${styles.half}`}>
      <div className={styles.panelHead}>
        <h3>Token price against the share</h3>
      </div>
      {listed.length ? (
        <ul className={styles.gaps}>
          {listed.map((row) => (
            <GapRow key={row.mint} row={row} />
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>Waiting for share reference prices.</p>
      )}
      <p className={styles.note}>
        The scale runs from −1% (token cheaper than its share reference) to +1%
        (dearer). The share price stands still while the US market is closed.
      </p>
    </div>
  );
}

function GapRow({ row }: { row: MarketRow }) {
  const price = useLiveField(row, "price");
  const share = useLiveField(row, "reference");
  const gap = shareGap({ price, reference: share });
  if (!gap || !share) return null;
  const percent = Number(gap.raw) / 10 ** gap.decimals;
  const at = Math.min(Math.max(percent / GAP_SCALE, -1), 1) * 50 + 50;
  return (
    <li>
      <strong>{row.symbol}</strong>
      <span className={styles.gapScale} aria-hidden="true">
        <span style={{ left: `${at}%` }} />
      </span>
      <span className={styles.gapFigure}>
        <Roll text={formatPercent(gap)} />
        <span>share {formatUsd(share.price)}</span>
      </span>
    </li>
  );
}

const MOVERS_SHOWN = 5;

function MoversPanel({ data }: { data: LandingMarket }) {
  const pulse = useLive((state) => state.pulse) ?? data.pulse;
  const lists = [
    ["Rising", pulse.gainers],
    ["Falling", pulse.losers],
  ] as const;
  const largest = Math.max(
    1,
    ...lists.flatMap(([, movers]) =>
      movers.map((m) => Math.abs(Number(m.change24h?.raw ?? 0))),
    ),
  );
  return (
    <div className={`${styles.panel} ${styles.half}`}>
      <div className={styles.panelHead}>
        <h3>Biggest moves, 24h</h3>
      </div>
      <div className={styles.movers}>
        {lists.map(([title, movers]) => (
          <div key={title}>
            <h4>{title}</h4>
            <ul>
              {movers.slice(0, MOVERS_SHOWN).map((mover) => (
                <li
                  key={mover.symbol}
                  data-direction={directionOf(mover.change24h)}
                >
                  <Link href={routes.stock(mover.symbol)}>
                    <span
                      className={styles.moverBar}
                      aria-hidden="true"
                      style={{
                        width: `${(Math.abs(Number(mover.change24h?.raw ?? 0)) / largest) * 100}%`,
                      }}
                    />
                    <span>{mover.symbol}</span>
                    <Percent value={mover.change24h} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
