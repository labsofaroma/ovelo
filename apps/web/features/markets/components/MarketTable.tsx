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
import { RowChart } from "./RowChart";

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
          <span className="max-xl:hidden">
            {" "}
            Charts are{" "}
            <a
              href="https://www.tradingview.com/"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              TradingView
            </a>{" "}
            drawings of Jupiter 15-minute closes.
          </span>
        </TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="max-md:px-1">
              Asset
            </TableHead>
            <TableHead scope="col" className="px-1 max-xl:hidden">
              Chart
            </TableHead>
            <TableHead
              scope="col"
              className="text-right max-md:px-1 max-md:whitespace-normal"
            >
              Token price
            </TableHead>
            <TableHead scope="col" className="text-right max-md:hidden">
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
              <TableHead scope="col" className="pl-0 max-md:w-11 max-md:px-0">
                <span className="sr-only">Watchlist</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.mint}>
              <TableCell className="relative py-2.5 pr-2 max-md:w-px max-md:px-1">
                <span className="flex items-center gap-3 max-md:gap-2 max-[359px]:gap-0">
                  <AssetAvatar
                    asset={{
                      symbol: row.symbol,
                      mint: row.mint,
                      issuer: row.issuer,
                      underlyingSymbol: row.underlyingSymbol,
                      logoUrl: row.logoUrl,
                    }}
                    ImageComponent={NextAvatarImage}
                    className="max-[359px]:hidden"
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
                      className="max-w-36 truncate text-caption text-muted max-md:max-w-20 max-[359px]:hidden 2xl:max-w-56"
                    >
                      {row.name}
                    </span>
                  </span>
                </span>
              </TableCell>
              <TableCell className="w-42 px-1 py-2 max-xl:hidden">
                <RowChart row={row} />
              </TableCell>
              <TableCell className="text-right max-md:px-1">
                <span className="flex flex-col items-end gap-0.5">
                  <PriceCell row={row} compact />
                  <span className="md:hidden">
                    <LiveChange row={row} />
                  </span>
                </span>
              </TableCell>
              <TableCell className="text-right max-md:hidden">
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
                <TableCell className="w-14 py-1 pl-0 text-right max-md:w-11 max-md:px-0">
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
