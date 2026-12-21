"use client";

import { useState, type ReactNode } from "react";
import type { Fixed } from "../../shared/fixed";
import styles from "./live.module.css";

type Move = "up" | "down" | "changed";

/** Tints its content briefly when the printed text changes; still on the first render. */
export function Tick({
  text,
  value,
  children,
}: {
  /** What is printed. A change too small to print is not shown as one. */
  text: string;
  /** Gives the tint a direction. */
  value?: Fixed | null;
  children?: ReactNode;
}) {
  const [last, setLast] = useState<{
    text: string;
    value: Fixed | null;
    move: Move | null;
    count: number;
  }>({ text, value: value ?? null, move: null, count: 0 });
  if (last.text !== text) {
    const from = last.value;
    const comparable = from && value && from.decimals === value.decimals;
    const move: Move = !comparable
      ? "changed"
      : BigInt(value.raw) > BigInt(from.raw)
        ? "up"
        : "down";
    setLast({ text, value: value ?? null, move, count: last.count + 1 });
  }
  return (
    // A new key restarts the animation when two changes follow each other.
    <span
      key={last.count}
      data-tick={last.move ?? undefined}
      className={last.move ? styles[last.move] : undefined}
    >
      {children ?? text}
    </span>
  );
}
