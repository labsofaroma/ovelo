"use client";

import { cn } from "@ovelo/ui";
import { Tick } from "../../live/components/Tick";
import { useLiveField } from "../../live/store";
import { formatUsd } from "../../shared/fixed";
import { livePriceSource, REFERENCE_SOURCE_LABEL } from "../labels";
import type { MarketRow } from "../schema";
import { BrandLogos } from "../../shared/components/BrandLogo";

/**
 * Token price with its source, or the honest "no token price" state. An underlying-share
 * reference quote is shown only as a separately labelled line, never as the token price.
 * Compact tables hide the source line on phones so the price itself stays on screen.
 */
export function PriceCell({
  row,
  compact = false,
}: {
  row: MarketRow;
  compact?: boolean;
}) {
  const price = useLiveField(row, "price");
  const priceSource = useLiveField(row, "priceSource");
  const reference = useLiveField(row, "reference");
  return (
    <span className="flex flex-col items-end gap-0.5">
      {price ? (
        <>
          <span className="font-semibold text-ink">
            <Tick text={formatUsd(price)} value={price} />
          </span>
          {priceSource ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-micro text-muted",
                compact && "max-md:hidden",
              )}
            >
              <BrandLogos text={livePriceSource(priceSource).label} size={12} />
              {livePriceSource(priceSource).label}
            </span>
          ) : null}
        </>
      ) : (
        <span className="text-muted">No token price</span>
      )}
      {!price && reference ? (
        <span
          className={cn("text-micro text-muted", compact && "max-md:hidden")}
        >
          Share ref. {formatUsd(reference.price)} (
          <BrandLogos
            text={REFERENCE_SOURCE_LABEL[reference.source]}
            size={12}
            className="mr-1 align-[-0.15em]"
          />
          {REFERENCE_SOURCE_LABEL[reference.source]})
        </span>
      ) : null}
    </span>
  );
}
