"use client";

import Link from "next/link";
import { AssetAvatar, Change } from "@ovelo/ui";
import { LivePrice } from "../../live/components/LiveFigures";
import { Tick } from "../../live/components/Tick";
import { useLive } from "../../live/store";
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import { changeProp, formatPercent } from "../../shared/fixed";
import { routes } from "../../shared/routes";
import type { MarketRow, Pulse } from "../schema";

type Mover = Pulse["gainers"][number];

const noPrice = (
  <span className="text-small font-normal text-muted">No token price</span>
);

/**
 * One row of token cards for a mover ranking: the server's snapshot first, then the live pulse,
 * which can reorder it. Logo and token price come from the mover's catalog row; a mover without
 * a row still shows its symbol, name and change.
 */
export function MoverCards({
  ranking,
  movers: initial,
  rows,
  empty,
}: {
  ranking: "topVolume" | "gainers" | "losers";
  movers: readonly Mover[];
  /** Catalog rows of `movers`. */
  rows: readonly MarketRow[];
  empty: string;
}) {
  const live = useLive((state) => state.pulse?.[ranking]);
  const listings = useLive((state) => state.listings);
  const movers = live ?? initial;
  if (!movers.length)
    return (
      <p className="rounded-tile border border-dashed border-line px-6 py-8 text-center text-small text-muted">
        {empty}
      </p>
    );
  return (
    // `relative` keeps the cards' screen-reader labels inside this scroller, not the page.
    <ul className="relative -mx-5 flex gap-3 overflow-x-auto overscroll-x-contain px-5 pt-1 pb-2 md:-mx-8 md:px-8">
      {movers.map((mover) => {
        const row =
          rows.find((r) => r.symbol === mover.symbol) ?? listings[mover.symbol];
        return (
          <li key={mover.symbol} className="w-44 shrink-0 md:w-52">
            <Link
              href={routes.stock(mover.symbol)}
              className="flex h-full flex-col gap-3 rounded-tile border border-line bg-raised p-4 transition-colors motion-fast hover:border-border-strong focus-ring"
            >
              <span className="flex items-center gap-2.5">
                {row ? (
                  <AssetAvatar
                    asset={{
                      symbol: row.symbol,
                      mint: row.mint,
                      issuer: row.issuer,
                      underlyingSymbol: row.underlyingSymbol,
                      logoUrl: row.logoUrl,
                    }}
                    size="sm"
                    ImageComponent={NextAvatarImage}
                  />
                ) : null}
                <span className="min-w-0 truncate text-caption font-semibold text-muted">
                  {mover.symbol}
                </span>
              </span>
              <span className="line-clamp-1 text-small font-medium text-ink">
                {mover.name}
              </span>
              <strong className="mt-auto font-display text-title font-medium tabular-nums text-ink">
                {row ? <LivePrice row={row} empty={noPrice} /> : noPrice}
              </strong>
              <span className="flex items-center justify-between gap-2">
                <Tick
                  text={mover.change24h ? formatPercent(mover.change24h) : ""}
                >
                  <Change
                    percent={changeProp(mover.change24h)}
                    percentDigits={2}
                  />
                </Tick>
                <span className="text-micro text-muted">24h</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
