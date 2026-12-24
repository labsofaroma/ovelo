"use client";

import { useEffect, useState } from "react";
import { AssetAvatar } from "@ovelo/ui";
import { useShallow } from "zustand/react/shallow";
import { useLive, useLiveField, withPatch } from "../../../live/store";
import type { BasketSummary, MarketRow } from "../../../markets/schema";
import { NextAvatarImage } from "../../../shared/components/NextAvatarImage";
import {
  formatPercent,
  formatUsd,
  toBigInt,
  type Fixed,
} from "../../../shared/fixed";
import { formatObservedAt } from "../../../shared/freshness";
import { basketChange } from "../../live";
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
export function Percent({
  value,
  still = false,
}: {
  value: Fixed | null;
  still?: boolean;
}) {
  return value ? (
    <span className={styles.percent} data-direction={directionOf(value)}>
      {still ? formatPercent(value) : <Roll text={formatPercent(value)} />}
    </span>
  ) : (
    <span className={styles.percent}>n/a</span>
  );
}

/** `still`: plain text, for the moving price line, where sliding digits cannot be seen. */
export function Price({ row, still }: { row: MarketRow; still?: boolean }) {
  const price = useLiveField(row, "price");
  if (!price) return <>No price</>;
  return still ? <>{formatUsd(price)}</> : <Roll text={formatUsd(price)} />;
}

export function Change({ row, still }: { row: MarketRow; still?: boolean }) {
  return <Percent value={useLiveField(row, "change24h")} still={still} />;
}

/** A basket's 24h change at its published weights, following its members. */
export function useBasketChange(
  basket: BasketSummary | undefined,
  rows: readonly MarketRow[],
): Fixed | null {
  return useLive(
    useShallow((state) => {
      if (!basket) return null;
      const members = new Set(basket.members.map((member) => member.mint));
      return basketChange(
        basket,
        new Map(
          rows
            .filter((row) => members.has(row.mint))
            .map((row) => [row.mint, withPatch(row, state.patches[row.mint])]),
        ),
      );
    }),
  );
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
 * Hovering or focusing the area holds it, and so does scrolling it off screen.
 */
export function useRotation(count: number, ms: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [area, setArea] = useState<HTMLElement | null>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!area || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) =>
      setAway(entries.at(-1)?.isIntersecting === false),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, [area]);
  useEffect(() => {
    if (!playing || held || away || count < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, ms);
    return () => clearInterval(timer);
  }, [playing, held, away, count, ms]);
  return {
    index: count ? index % count : 0,
    playing,
    toggle: () => setPlaying((value) => !value),
    pick: (next: number) => {
      setPlaying(false);
      setIndex(next);
    },
    /** Spread on the rotating area. */
    hold: {
      ref: setArea,
      onPointerEnter: () => setHeld(true),
      onPointerLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: () => setHeld(false),
    },
  };
}
