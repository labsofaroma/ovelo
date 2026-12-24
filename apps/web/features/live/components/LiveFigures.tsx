"use client";

import { Change } from "@ovelo/ui";
import type { MarketRow } from "../../markets/schema";
import {
  changeProp,
  formatCompactUsd,
  formatPercent,
  formatUsd,
} from "../../shared/fixed";
import { useLiveField } from "../store";
import { Tick } from "./Tick";

/** The token price, or `empty` when none was observed. */
export function LivePrice({
  row,
  empty,
}: {
  row: MarketRow;
  empty: React.ReactNode;
}) {
  const price = useLiveField(row, "price");
  return price ? <Tick text={formatUsd(price)} value={price} /> : empty;
}

export function LiveChange({ row }: { row: MarketRow }) {
  const change24h = useLiveField(row, "change24h");
  return (
    <Tick text={change24h ? formatPercent(change24h) : ""}>
      <Change percent={changeProp(change24h)} percentDigits={2} />
    </Tick>
  );
}

/** A large dollar figure ("$8.18M"), or an honest "Not observed". */
export function LiveCompact({
  row,
  field,
}: {
  row: MarketRow;
  field: "volume24h" | "marketCap" | "liquidity";
}) {
  const value = useLiveField(row, field);
  return value ? (
    <Tick text={formatCompactUsd(value)} value={value} />
  ) : (
    <span className="font-normal text-muted">Not observed</span>
  );
}
