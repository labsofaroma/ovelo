"use client";

import { useEffect, useState } from "react";
import { cn } from "@ovelo/ui";
import { useLive } from "../store";
import styles from "./live.module.css";

/** Without a new provider answer for this long, the figures are no longer called live. */
export const LIVE_FOR_MS = 30_000;

/**
 * "Live · Jupiter · checked 2s ago", counting every second. It is the age of the last provider
 * answer, so it keeps growing (and turns to "Paused") when the feed stops.
 */
export function LiveStatus({ className }: { className?: string }) {
  const receivedAt = useLive((state) => state.receivedAt);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (receivedAt === null) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 1_000);
    return () => clearInterval(timer);
  }, [receivedAt]);
  if (receivedAt === null || now === null) return null;
  const age = Math.max(0, now - receivedAt);
  const live = age < LIVE_FOR_MS;
  const seconds = Math.floor(age / 1_000);
  const ago =
    seconds < 60 ? `${seconds}s ago` : `${Math.floor(seconds / 60)}m ago`;
  return (
    <span
      data-live={live ? "live" : "paused"}
      className={cn(
        "inline-flex items-center gap-1.5 text-caption tabular-nums text-muted",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          live ? `bg-up ${styles.dot}` : "bg-border-strong",
        )}
      />
      <span className="font-medium text-ink">{live ? "Live" : "Paused"}</span>
      <span>· Jupiter · checked {ago}</span>
    </span>
  );
}
