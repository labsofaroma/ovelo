"use client";

import { useId, useState, type PointerEvent } from "react";
import type { Candle } from "../../live";
import { formatUsd } from "../../../shared/fixed";
import styles from "./live.module.css";

const TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

type Placed = { x: number; y: number };

/** Positions in percent of the box. Drawing only; every label is formatted from the raw value. */
export function place(points: readonly Candle[], pad = 6): Placed[] {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return [];
  const values = points.map((p) => Number(p.c.raw));
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const time = last.t - first.t || 1;
  return points.map((p, i) => ({
    x: ((p.t - first.t) / time) * 100,
    y: span ? pad + (1 - (values[i]! - min) / span) * (100 - pad * 2) : 50,
  }));
}

const path = (placed: readonly Placed[]) =>
  placed
    .map(({ x, y }, i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join("");

/** Observed prices as a line, by time. `explore` adds a cursor that reads out single points. */
export function LineChart({
  points,
  direction,
  label,
  explore = false,
  live = false,
  className,
}: {
  points: readonly Candle[];
  direction: "up" | "down" | "flat";
  /** Accessible description; without one the chart is decoration beside printed figures. */
  label?: string;
  explore?: boolean;
  live?: boolean;
  className?: string;
}) {
  const gradient = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const placed = place(points);
  const end = placed.at(-1);
  if (!end) return null;
  const line = path(placed);
  const at = cursor === null ? null : placed[cursor];
  const read = cursor === null ? null : points[cursor];

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    let nearest = 0;
    placed.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(placed[nearest]!.x - x)) nearest = i;
    });
    setCursor(nearest);
  };

  return (
    <div
      className={`${styles.chart} ${className ?? ""}`}
      data-direction={direction}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerMove={explore ? move : undefined}
      onPointerLeave={explore ? () => setCursor(null) : undefined}
    >
      <svg
        className={styles.plot}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.32" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line}L100 100L0 100Z`} fill={`url(#${gradient})`} />
        <path
          className={styles.line}
          d={line}
          fill="none"
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {live ? (
        <span
          className={styles.endDot}
          style={{ left: `${end.x}%`, top: `${end.y}%` }}
        />
      ) : null}
      {at && read ? (
        <>
          <span className={styles.cursor} style={{ left: `${at.x}%` }} />
          <span
            className={styles.cursorDot}
            style={{ left: `${at.x}%`, top: `${at.y}%` }}
          />
          <span
            className={styles.readout}
            style={{ left: `${Math.min(Math.max(at.x, 18), 82)}%` }}
          >
            <strong>{formatUsd(read.c)}</strong> {TIME.format(read.t)}
          </span>
        </>
      ) : null}
    </div>
  );
}
