import { AssetAvatar, Callout, cn } from "@ovelo/ui";
import type { ReactNode } from "react";
import { LiveFeed } from "../../live/components/LiveFeed";
import {
  LiveChange,
  LiveCompact,
  LivePrice,
} from "../../live/components/LiveFigures";
import {
  LiveReferenceAsOf,
  LiveReferencePrice,
  LiveTokenAsOf,
} from "../../live/components/LiveObserved";
import { LiveStatus } from "../../live/components/LiveStatus";
import { CatalogSourceBadge } from "../../markets/components/CatalogSourceBadge";
import type { MarketRow } from "../../markets/schema";
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import { issuerTicker } from "../../../lib/sdk/research/yahoo-symbol";
import { WatchToggle } from "../../watchlist/components/WatchToggle";

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-small font-medium tabular-nums text-ink">
        {children}
      </dd>
    </div>
  );
}

/**
 * Token strip above the chart: identity, the observed token price and market figures with their
 * source/time, and the separate underlying-share reference (never a price the token trades at).
 */
export function StockHeader({ row }: { row: MarketRow }) {
  const underlying = issuerTicker(row.underlyingSymbol, row.underlyingMic);
  return (
    <section
      aria-labelledby="stock-title"
      className="flex min-w-0 flex-col gap-3 rounded-panel border border-line bg-panel-gradient p-4 text-ink edge-highlight md:px-5"
    >
      <LiveFeed mints={[row.mint]} />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <div className="flex min-w-0 items-center gap-4">
          <AssetAvatar
            size="lg"
            asset={{
              symbol: row.symbol,
              mint: row.mint,
              issuer: row.issuer,
              underlyingSymbol: row.underlyingSymbol,
              logoUrl: row.logoUrl,
            }}
            ImageComponent={NextAvatarImage}
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1
              id="stock-title"
              className="font-display text-section leading-tight tracking-[-0.03em] text-ink"
            >
              {row.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-small text-muted">
              <span className="font-medium text-ink">{row.symbol}</span>
              <CatalogSourceBadge row={row} linked />
            </div>
          </div>
        </div>
        <WatchToggle mint={row.mint} symbol={row.symbol} showLabel />
      </div>

      <div className="flex flex-wrap items-end gap-x-7 gap-y-3 border-t border-line pt-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-caption text-muted">Token price</h2>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className={cn(
                "font-display leading-none tabular-nums tracking-[-0.04em]",
                row.price ? "text-[2rem] text-ink" : "text-title text-muted",
              )}
            >
              <LivePrice row={row} empty="No token price observed" />
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <LiveChange row={row} />
              <span className="text-caption text-muted">24h</span>
            </span>
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-6 gap-y-3">
          <Figure label="Token market cap">
            <LiveCompact row={row} field="marketCap" />
          </Figure>
          <Figure label="Pool liquidity">
            <LiveCompact row={row} field="liquidity" />
          </Figure>
          <Figure label="24h token volume">
            <LiveCompact row={row} field="volume24h" />
          </Figure>
          {row.reference ? (
            <Figure label={`${underlying} share reference`}>
              <LiveReferencePrice row={row} />
            </Figure>
          ) : null}
        </dl>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <LiveStatus />
        <LiveTokenAsOf row={row} />
        {row.reference ? (
          <>
            <LiveReferenceAsOf row={row} />
            <p className="text-caption text-muted">
              The share reference is a quote for {underlying}, not a price you
              can trade the token at.
            </p>
          </>
        ) : null}
      </div>

      {row.tradingNotice ? (
        <Callout tone={row.tradingHalted ? "danger" : "warning"}>
          {row.tradingNotice}
        </Callout>
      ) : null}
    </section>
  );
}
