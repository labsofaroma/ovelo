"use client";

import { useEffect, useState } from "react";
import { AssetAvatar } from "@ovelo/ui";
import { useLive, useLiveRow } from "../../../live/store";
import type { MarketRow } from "../../../markets/schema";
import { NextAvatarImage } from "../../../shared/components/NextAvatarImage";
import {
  formatPercent,
  formatUsd,
  toBigInt,
  type Fixed,
} from "../../../shared/fixed";
import { formatObservedAt } from "../../../shared/freshness";
import { Roll } from "./Roll";
import styles from "./live.module.css";

export function directionOf(value: Fixed | null): "up" | "down" | "flat" {
  const raw = value ? toBigInt(value) : 0n;
  return raw > 0n ? "up" : raw < 0n ? "down" : "flat";
}

export function Logo({
  row,
  className,
}: {
  row: MarketRow;
  className?: string;
}) {
  return (
    <AssetAvatar
      asset={{
        symbol: row.symbol,
        mint: row.mint,
        issuer: row.issuer,
        underlyingSymbol: row.underlyingSymbol,
        logoUrl: row.logoUrl,
      }}
      size="sm"
      className={className}
      ImageComponent={NextAvatarImage}
    />
  );
}

/** A signed percentage in its direction's colour. The sign carries it without the colour. */
export function Percent({ value }: { value: Fixed | null }) {
  return value ? (
    <span className={styles.percent} data-direction={directionOf(value)}>
      <Roll text={formatPercent(value)} />
    </span>
  ) : (
    <span className={styles.percent}>n/a</span>
  );
}

export function Price({ row }: { row: MarketRow }) {
  const { price } = useLiveRow(row);
  return price ? <Roll text={formatUsd(price)} /> : <>No price</>;
}

export function Change({ row }: { row: MarketRow }) {
  return <Percent value={useLiveRow(row).change24h} />;
}

/** The catalog snapshot's time until the stream answers; LiveStatus takes over from there. */
export function SnapshotTime({ asOf }: { asOf: string }) {
  const live = useLive((state) => state.receivedAt !== null);
  return live ? null : (
    <span className={styles.note}>
      Jupiter · as of <time dateTime={asOf}>{formatObservedAt(asOf)}</time>
    </span>
  );
}

/** The time now, ticking every `ms`; null during server render and hydration. */
export function useNow(ms: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}

/**
 * Walks through `count` items until the visitor picks one, pauses it, or prefers less motion.
 * Hovering or focusing the area holds it.
 */
export function useRotation(count: number, ms: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!playing || held || count < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, ms);
    return () => clearInterval(timer);
  }, [playing, held, count, ms]);
  return {
    index: count ? index % count : 0,
    playing,
    toggle: () => setPlaying((value) => !value),
    pick: (next: number) => {
      setPlaying(false);
      setIndex(next);
    },
    hold: {
      onPointerEnter: () => setHeld(true),
      onPointerLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: () => setHeld(false),
    },
  };
}
