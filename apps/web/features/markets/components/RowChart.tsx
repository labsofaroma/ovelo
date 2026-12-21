"use client";

import { Skeleton } from "@ovelo/ui";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { routes } from "../../shared/routes";
import { thumbnailUrl } from "../../stock/token-charts";

/** A row must stay in view this long before its chart loads, so scrolling past costs nothing. */
const DWELL_MS = 250;

/**
 * DexScreener's live chart of the token, as a thumbnail in a table row. The frame is laid out at a
 * size the provider can draw, then scaled down and offset so only the plot shows. Each frame is a
 * whole chart app, so it exists only while its row is on screen (never where the column is hidden).
 * It takes no pointer or focus: the thumbnail links to the stock page, as the row's name does.
 */
export function RowChart({ mint, symbol }: { mint: string; symbol: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer);
        if (entries.at(-1)?.isIntersecting) {
          timer = setTimeout(() => setVisible(true), DWELL_MS);
        } else {
          setVisible(false);
          setLoaded(false);
        }
      },
      { rootMargin: "80px 0px" },
    );
    if (box.current) observer.observe(box.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={box}
      className="relative h-14 w-40 overflow-hidden rounded-badge border border-line bg-bg"
    >
      {visible ? (
        // Sandboxed like the stock page's chart: the provider can never move the wallet page.
        <iframe
          data-third-party-chart="dexscreener"
          src={thumbnailUrl(mint)}
          title={`${symbol} token chart by DexScreener`}
          onLoad={() => setLoaded(true)}
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="strict-origin"
          tabIndex={-1}
          inert
          className="pointer-events-none absolute -top-3 -left-0.5 h-[340px] w-[600px] max-w-none origin-top-left scale-[0.3] border-0"
        />
      ) : null}
      {loaded ? null : (
        <Skeleton className="absolute inset-0 size-full rounded-none" />
      )}
      <Link
        href={routes.stock(symbol)}
        prefetch={false}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0"
      />
    </div>
  );
}
