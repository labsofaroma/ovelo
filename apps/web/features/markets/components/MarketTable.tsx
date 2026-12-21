import Link from "next/link";
import {
  AssetAvatar,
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
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import { formatObservedAt } from "../../shared/freshness";
import { routes } from "../../shared/routes";
import { WatchToggle } from "../../watchlist/components/WatchToggle";
import type { MarketRow } from "../schema";
import { CatalogSourceBadge } from "./CatalogSourceBadge";
import { PriceCell } from "./PriceCell";

export interface MarketTableProps {
  rows: readonly MarketRow[];
  asOf: string;
  caption: string;
  /** Hide the watch column (e.g. a compact table on another page). */
  watchable?: boolean;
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
  return (
    <div className="overflow-hidden rounded-tile border border-line">
      <LiveFeed mints={rows.map((row) => row.mint)} />
      <Table>
        <TableCaption className="border-t border-line px-4 py-3 text-left text-caption text-muted">
          {caption} Snapshot {formatObservedAt(asOf) ?? "time unavailable"}.
          Figures are token-market observations; a missing value means it was
          not observed.
        </TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col">Asset</TableHead>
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
            <TableHead scope="col" className="max-lg:hidden">
              Catalog
            </TableHead>
            {watchable ? (
              <TableHead scope="col">
                <span className="sr-only">Watchlist</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.mint}>
              <TableCell className="relative py-2.5">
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
                    <span className="truncate text-caption text-muted">
                      {row.name}
                    </span>
                  </span>
                </span>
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
              <TableCell className="max-lg:hidden">
                <CatalogSourceBadge row={row} />
              </TableCell>
              {watchable ? (
                <TableCell className="w-14 py-1 text-right">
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
