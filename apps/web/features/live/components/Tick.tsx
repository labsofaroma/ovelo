"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@ovelo/ui";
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
    // Two names for each animation: switching restarts it, and the figure's elements stay.
    <span
      data-tick={last.move ?? undefined}
      className={
        last.move
          ? cn(styles[last.move], last.count % 2 === 0 && styles.again)
          : undefined
      }
    >
      {children ?? text}
    </span>
  );
}
