import { AssetAvatar, Callout, Change, cn } from "@ovelo/ui";
import type { ReactNode } from "react";
import { CatalogSourceBadge } from "../../markets/components/CatalogSourceBadge";
import {
  PRICE_SOURCE_LABEL,
  PRICE_SOURCE_URL,
  REFERENCE_SOURCE_LABEL,
} from "../../markets/labels";
import type { MarketRow } from "../../markets/schema";
import { AsOf } from "../../shared/components/AsOf";
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import {
  changeProp,
  formatCompactUsd,
  formatUsd,
  type Fixed,
} from "../../shared/fixed";
import { STALE_AFTER_MS } from "../../shared/freshness";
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

const compact = (value: Fixed | null) =>
  value ? (
    formatCompactUsd(value)
  ) : (
    <span className="font-normal text-muted">Not observed</span>
  );

/**
 * Token strip above the chart: identity, the observed token price and market figures with their
 * source/time, and the separate underlying-share reference (never a price the token trades at).
 */
export function StockHeader({ row }: { row: MarketRow }) {
  return (
    <section
      aria-labelledby="stock-title"
      className="flex flex-col gap-4 rounded-panel border border-line bg-panel-gradient p-5 text-ink edge-highlight md:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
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

      <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-line pt-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-caption text-muted">Token price</h2>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className={cn(
                "font-display leading-none tabular-nums tracking-[-0.04em]",
                row.price ? "text-[2rem] text-ink" : "text-title text-muted",
              )}
            >
              {row.price ? formatUsd(row.price) : "No token price observed"}
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <Change percent={changeProp(row.change24h)} />
              <span className="text-caption text-muted">24h</span>
            </span>
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-4">
          <Figure label="Token market cap">{compact(row.marketCap)}</Figure>
          <Figure label="Pool liquidity">{compact(row.liquidity)}</Figure>
          <Figure label="24h token volume">{compact(row.volume24h)}</Figure>
          {row.reference ? (
            <Figure label={`${row.underlyingSymbol} share reference`}>
              {formatUsd(row.reference.price)}
            </Figure>
          ) : null}
        </dl>
      </div>

      <div className="flex flex-col gap-1">
        <AsOf
          observedAt={row.priceObservedAt}
          source={row.priceSource ? PRICE_SOURCE_LABEL[row.priceSource] : null}
          sourceUrl={row.priceSource ? PRICE_SOURCE_URL[row.priceSource] : null}
          staleAfterMs={STALE_AFTER_MS.tokenPrice}
          label="Token figures observed"
        />
        {row.reference ? (
          <>
            <AsOf
              observedAt={row.reference.observedAt}
              source={REFERENCE_SOURCE_LABEL[row.reference.source]}
              staleAfterMs={STALE_AFTER_MS.reference}
              label="Share reference updated"
            />
            <p className="text-caption text-muted">
              The share reference is a quote for {row.underlyingSymbol}, not a
              price you can trade the token at.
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
