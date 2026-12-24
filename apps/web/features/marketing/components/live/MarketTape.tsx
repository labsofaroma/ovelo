"use client";

import Link from "next/link";
import { use } from "react";
import { TickerTrack } from "../../../markets/components/TickerTrack";
import type { MarketRow } from "../../../markets/schema";
import { routes } from "../../../shared/routes";
import type { MarketPromise } from "./HeroCards";
import { Change, Logo, Price } from "./parts";
import styles from "./live.module.css";

const SECONDS_PER_ITEM = 4;

/** The running price line under the hero, with live prices. No data, no line. */
export function MarketTape({ market }: { market: MarketPromise }) {
  const rows = use(market)?.rows.filter((row) => row.price && row.change24h);
  if (!rows?.length) return null;
  return (
    <section className={styles.tape} aria-label="Token prices, live">
      <TickerTrack
        seconds={rows.length * SECONDS_PER_ITEM}
        copy={<TapeItems rows={rows} copy />}
      >
        <TapeItems rows={rows} />
      </TickerTrack>
    </section>
  );
}

function TapeItems({
  rows,
  copy = false,
}: {
  rows: readonly MarketRow[];
  copy?: boolean;
}) {
  return (
    <ul className={styles.tapeItems}>
      {rows.map((row) => (
        <li key={row.mint}>
          <Link
            href={routes.stock(row.symbol)}
            prefetch={false}
            tabIndex={copy ? -1 : undefined}
          >
            <Logo row={row} className="size-6! rounded-full!" />
            <strong>{row.symbol}</strong>
            <Price row={row} still />
            <Change row={row} still />
          </Link>
        </li>
      ))}
    </ul>
  );
}
