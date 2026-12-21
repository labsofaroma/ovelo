"use client";

import { Pause, Play } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@ovelo/ui";
import styles from "./MarketTicker.module.css";

/**
 * Moves the line and lets people stop it (WCAG 2.2.2): the button, hovering or keyboard focus.
 * `copy` repeats `children` for a seamless loop and is hidden from assistive technology.
 */
export function TickerTrack({
  children,
  copy,
  seconds,
}: {
  children: ReactNode;
  copy: ReactNode;
  seconds: number;
}) {
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;
  return (
    <>
      <div
        className={cn(
          "min-w-0 flex-1",
          styles.viewport,
          paused && styles.paused,
        )}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible"))
            event.target.scrollIntoView({
              block: "nearest",
              inline: "nearest",
            });
        }}
        onBlur={(event) => {
          // The loop only lines up from an unscrolled start.
          if (!event.currentTarget.contains(event.relatedTarget))
            event.currentTarget.scrollLeft = 0;
        }}
      >
        <div
          className={styles.track}
          style={{ "--ticker-duration": `${seconds}s` } as CSSProperties}
        >
          {children}
          <div aria-hidden="true" className={cn("flex", styles.copy)}>
            {copy}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play price line" : "Pause price line"}
        className={cn(
          "flex w-11 shrink-0 cursor-pointer items-center justify-center self-stretch border-l border-line text-muted hover:text-ink focus-ring",
          styles.toggle,
        )}
      >
        <Icon className="size-3.5" aria-hidden />
      </button>
    </>
  );
}
