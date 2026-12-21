import Link from "next/link";
import { Suspense } from "react";
import {
  AssetAvatar,
  Skeleton,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ovelo/ui";
import { LiveFeed } from "../../live/components/LiveFeed";
import { LiveChange, LiveCompact } from "../../live/components/LiveFigures";
import { BrandLogo } from "../../shared/components/BrandLogo";
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import { formatObservedAt } from "../../shared/freshness";
import { routes } from "../../shared/routes";
import { getMintsWithoutPool } from "../../stock/pools";
import { WatchToggle } from "../../watchlist/components/WatchToggle";
import type { MarketRow } from "../schema";
import { CatalogSourceBadge } from "./CatalogSourceBadge";
import { PriceCell } from "./PriceCell";
import { RowChart } from "./RowChart";

export interface MarketTableProps {
  rows: readonly MarketRow[];
  asOf: string;
  caption: string;
  /** Hide the watch column (e.g. a compact table on another page). */
  watchable?: boolean;
}

/** Streams in after the table: the pool lookup never delays the listings. */
async function ChartCell({
  row,
  withoutPool,
}: {
  row: MarketRow;
  withoutPool: Promise<ReadonlySet<string>>;
}) {
  return (await withoutPool).has(row.mint) ? (
    <span className="text-caption text-muted">No pool to chart</span>
  ) : (
    <RowChart mint={row.mint} symbol={row.symbol} />
  );
}

/**
 * Server-rendered market table; its figures follow the live feed. Rows keep the order they were
 * sorted in, so nothing moves under a finger.
 */
export function MarketTable({
  rows,
  asOf,
  caption,
  watchable = true,
}: MarketTableProps) {
  const withoutPool = getMintsWithoutPool(rows.map((row) => row.mint));
  return (
    <div className="overflow-hidden rounded-tile border border-line">
      <LiveFeed mints={rows.map((row) => row.mint)} />
      <Table>
        <TableCaption className="border-t border-line px-4 py-3 text-left text-caption text-muted">
          {caption} Snapshot {formatObservedAt(asOf) ?? "time unavailable"}.
          Figures are token-market observations; a missing value means it was
          not observed.
          <span className="max-xl:hidden">
            {" "}
            Charts are by DexScreener, a third party, and cover the token’s
            Solana pools.
          </span>
        </TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col">Asset</TableHead>
            <TableHead scope="col" className="px-1 max-xl:hidden">
              <span className="inline-flex items-center gap-1.5">
                Chart
                <BrandLogo brand="dexscreener" size={12} />
              </span>
            </TableHead>
            <TableHead scope="col" className="text-right">
              Token price
            </TableHead>
            <TableHead scope="col" className="text-right">
              24h change
            </TableHead>
            <TableHead scope="col" className="text-right max-md:hidden">
              24h volume
            </TableHead>
            <TableHead scope="col" className="text-right max-lg:hidden">
              Market cap
            </TableHead>
            <TableHead scope="col" className="px-2 max-lg:hidden">
              Catalog
            </TableHead>
            {watchable ? (
              <TableHead scope="col" className="pl-0">
                <span className="sr-only">Watchlist</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.mint}>
              <TableCell className="relative py-2.5 pr-2">
                <span className="flex items-center gap-3">
                  <AssetAvatar
                    asset={{
                      symbol: row.symbol,
                      mint: row.mint,
                      issuer: row.issuer,
                      underlyingSymbol: row.underlyingSymbol,
                      logoUrl: row.logoUrl,
                    }}
                    ImageComponent={NextAvatarImage}
                  />
                  <span className="flex min-w-0 flex-col">
                    <Link
                      href={routes.stock(row.symbol)}
                      className="w-fit rounded-badge text-small font-semibold text-ink underline-offset-2 after:absolute after:inset-0 hover:underline focus-ring"
                    >
                      {row.symbol}
                    </Link>
                    <span
                      title={row.name}
                      className="max-w-36 truncate text-caption text-muted 2xl:max-w-56"
                    >
                      {row.name}
                    </span>
                  </span>
                </span>
              </TableCell>
              <TableCell className="w-42 px-1 py-2 max-xl:hidden">
                <Suspense fallback={<Skeleton className="h-14 w-40" />}>
                  <ChartCell row={row} withoutPool={withoutPool} />
                </Suspense>
              </TableCell>
              <TableCell className="text-right">
                <PriceCell row={row} />
              </TableCell>
              <TableCell className="text-right">
                <LiveChange row={row} />
              </TableCell>
              <TableCell className="text-right text-muted max-md:hidden">
                <LiveCompact row={row} field="volume24h" />
              </TableCell>
              <TableCell className="text-right text-muted max-lg:hidden">
                <LiveCompact row={row} field="marketCap" />
              </TableCell>
              <TableCell className="px-2 max-lg:hidden">
                <CatalogSourceBadge row={row} />
              </TableCell>
              {watchable ? (
                <TableCell className="w-14 py-1 pl-0 text-right">
                  <WatchToggle mint={row.mint} symbol={row.symbol} />
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
