"use client";

import { livePriceSource, REFERENCE_SOURCE_LABEL } from "../../markets/labels";
import type { MarketRow } from "../../markets/schema";
import { AsOf } from "../../shared/components/AsOf";
import { formatUsd } from "../../shared/fixed";
import { formatObservedAt, STALE_AFTER_MS } from "../../shared/freshness";
import { useLiveField } from "../store";
import { Tick } from "./Tick";

/** Source and time of the token figures, following the live row. */
export function LiveTokenAsOf({ row }: { row: MarketRow }) {
  const priceObservedAt = useLiveField(row, "priceObservedAt");
  const priceSource = useLiveField(row, "priceSource");
  const source = priceSource ? livePriceSource(priceSource) : null;
  return (
    <AsOf
      observedAt={priceObservedAt}
      source={source?.label}
      sourceUrl={source?.url}
      staleAfterMs={STALE_AFTER_MS.tokenPrice}
      label="Token figures observed"
    />
  );
}

export function LiveReferenceAsOf({ row }: { row: MarketRow }) {
  const reference = useLiveField(row, "reference");
  return reference ? (
    <AsOf
      observedAt={reference.observedAt}
      source={REFERENCE_SOURCE_LABEL[reference.source]}
      staleAfterMs={STALE_AFTER_MS.reference}
      label="Share reference updated"
    />
  ) : null;
}

export function LiveReferencePrice({ row }: { row: MarketRow }) {
  const reference = useLiveField(row, "reference");
  return reference ? (
    <Tick text={formatUsd(reference.price)} value={reference.price} />
  ) : null;
}

/** The price line of the floating Buy bar. */
export function LivePriceDetail({ row }: { row: MarketRow }) {
  const price = useLiveField(row, "price");
  const priceSource = useLiveField(row, "priceSource");
  const priceObservedAt = useLiveField(row, "priceObservedAt");
  const observed = priceObservedAt ? formatObservedAt(priceObservedAt) : null;
  if (!price || !priceSource || !observed)
    return <span>No token price observed</span>;
  return (
    <>
      <span className="tabular-nums text-ink">
        <Tick text={formatUsd(price)} value={price} />
      </span>
      <span>
        {livePriceSource(priceSource).label} ·{" "}
        <time dateTime={priceObservedAt ?? undefined}>{observed}</time>
      </span>
    </>
  );
}
