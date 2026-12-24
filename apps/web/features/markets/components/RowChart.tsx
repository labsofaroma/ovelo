"use client";

import { Skeleton } from "@ovelo/ui";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveRow } from "../../live/store";
import { routes } from "../../shared/routes";
import {
  endCandlesAtPrice,
  moveOf,
  tokenPlotPoints,
} from "../../stock/components/chart-points";
import {
  MIN_CHART_CLOSES,
  tokenCandleSchema,
  type TokenCandle,
} from "../chart-ranges";
import type { MarketRow } from "../schema";

/** The chart library loads with the first chart drawn, not with the page (first-load JS budget). */
const PricePlot = dynamic(
  () =>
    import("../../stock/components/PricePlot").then((m) => ({
      default: m.PricePlot,
    })),
  { ssr: false },
);

/** A row must stay in view this long before its chart loads, so scrolling past costs nothing. */
const DWELL_MS = 250;
const VIEW_MARGIN_PX = 80;

/** The chart column is hidden on narrow screens, and a hidden box has no layout. */
function nearView(node: HTMLElement): boolean {
  if (node.getClientRects().length === 0) return false;
  const rect = node.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  return (
    rect.bottom >= -VIEW_MARGIN_PX &&
    rect.top <= window.innerHeight + VIEW_MARGIN_PX
  );
}

/**
 * Compact TradingView drawing of the token's Jupiter 15-minute closes. The chart exists only
 * while its row is on screen. It takes no pointer or focus: the thumbnail links to the stock page.
 */
export function RowChart({ row }: { row: MarketRow }) {
  const live = useLiveRow(row);
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [candles, setCandles] = useState<TokenCandle[] | null>(null);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onScreen = false;

    const enter = () => {
      if (onScreen) return;
      onScreen = true;
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(true), DWELL_MS);
    };
    const leave = () => {
      if (!onScreen && !timer) return;
      onScreen = false;
      clearTimeout(timer);
      timer = undefined;
      setVisible(false);
      setCandles(null);
    };
    const sync = () => {
      if (nearView(node)) enter();
      else leave();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.at(-1)?.isIntersecting === true;
        if (hit) enter();
        else if (!nearView(node)) leave();
      },
      { rootMargin: `${VIEW_MARGIN_PX}px 0px` },
    );
    observer.observe(node);
    // A missed observer callback must not leave a visible chart cell empty.
    sync();
    window.addEventListener("scroll", sync, { passive: true, capture: true });
    window.addEventListener("resize", sync);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("scroll", sync, true);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    void fetch(`/api/v1/charts?mint=${encodeURIComponent(row.mint)}&range=1d`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("chart");
        const body = (await response.json()) as { candles?: unknown };
        if (!controller.signal.aborted)
          setCandles(tokenCandleSchema.array().parse(body.candles ?? []));
      })
      .catch(() => {
        if (!controller.signal.aborted) setCandles([]);
      });
    return () => controller.abort();
  }, [row.mint, visible]);

  const points = candles
    ? tokenPlotPoints(
        endCandlesAtPrice(candles, live.price, live.priceObservedAt),
      )
    : [];
  const ready = points.length >= MIN_CHART_CLOSES;

  return (
    <div
      ref={box}
      className="relative h-14 w-40 overflow-hidden rounded-badge border border-line bg-bg"
    >
      {visible && ready ? (
        <PricePlot
          compact
          points={points}
          tone={moveOf(candles?.[0]?.c, candles?.at(-1)?.c)}
          label={`${row.symbol} 24h price, TradingView`}
        />
      ) : null}
      {visible && candles && !ready ? (
        <span className="grid size-full place-items-center px-2 text-center text-caption text-muted">
          No chart
        </span>
      ) : null}
      {visible && (ready || candles) ? null : (
        <Skeleton className="absolute inset-0 size-full rounded-none" />
      )}
      <Link
        href={routes.stock(row.symbol)}
        prefetch={false}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0"
      />
    </div>
  );
}
