"use client";

import { Tick } from "../../live/components/Tick";
import { useLiveRow } from "../../live/store";
import { formatUsd } from "../../shared/fixed";
import { livePriceSource, REFERENCE_SOURCE_LABEL } from "../labels";
import type { MarketRow } from "../schema";
import { BrandLogos } from "../../shared/components/BrandLogo";

/**
 * Token price with its source, or the honest "no token price" state. An underlying-share
 * reference quote is shown only as a separately labelled line, never as the token price.
 */
export function PriceCell({ row: rendered }: { row: MarketRow }) {
  const row = useLiveRow(rendered);
  return (
    <span className="flex flex-col items-end gap-0.5">
      {row.price ? (
        <>
          <span className="font-semibold text-ink">
            <Tick text={formatUsd(row.price)} value={row.price} />
          </span>
          {row.priceSource ? (
            <span className="inline-flex items-center gap-1 text-micro text-muted">
              <BrandLogos
                text={livePriceSource(row.priceSource).label}
                size={12}
              />
              {livePriceSource(row.priceSource).label}
            </span>
          ) : null}
        </>
      ) : (
        <span className="text-muted">No token price</span>
      )}
      {!row.price && row.reference ? (
        <span className="text-micro text-muted">
          Share ref. {formatUsd(row.reference.price)} (
          <BrandLogos
            text={REFERENCE_SOURCE_LABEL[row.reference.source]}
            size={12}
            className="mr-1 align-[-0.15em]"
          />
          {REFERENCE_SOURCE_LABEL[row.reference.source]})
        </span>
      ) : null}
    </span>
  );
}
