"use client";

import { liveMessageSchema, MAX_LIVE_MINTS } from "./schema";
import { deliver } from "./store";

/**
 * One event stream per tab, whatever number of components ask for live figures. It closes while
 * the tab is hidden (no data or battery spent on a page nobody sees) and when nothing asks.
 */
export type Wanted = { mints: readonly string[]; pulse?: boolean };

const wanted = new Set<Wanted>();
let source: EventSource | null = null;
let openUrl: string | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let failures = 0;
let queued = false;
let listening = false;

export function liveUrl(all: Iterable<Wanted>): string | null {
  const list = [...all];
  // Sorted, so the same page always asks for the same URL.
  const mints = [...new Set(list.flatMap((w) => w.mints))]
    .slice(0, MAX_LIVE_MINTS)
    .sort();
  const pulse = list.some((w) => w.pulse);
  if (!mints.length && !pulse) return null;
  const query = [
    mints.length ? `mints=${mints.join(",")}` : "",
    pulse ? "pulse=1" : "",
  ];
  return `/api/v1/markets/live?${query.filter(Boolean).join("&")}`;
}

function close(): void {
  source?.close();
  source = null;
  openUrl = null;
  if (retry) clearTimeout(retry);
  retry = null;
}

function connect(url: string): void {
  close();
  openUrl = url;
  const next = new EventSource(url);
  source = next;
  next.onmessage = (event: MessageEvent<string>) => {
    failures = 0;
    try {
      deliver(liveMessageSchema.parse(JSON.parse(event.data)));
    } catch {
      // A malformed event is skipped; the figures on screen keep their own observation time.
    }
  };
  next.onerror = () => {
    // The browser reconnects by itself after a drop, but gives up on an HTTP error (429, 502).
    if (source !== next || next.readyState !== EventSource.CLOSED) return;
    failures += 1;
    retry = setTimeout(() => connect(url), Math.min(5_000 * failures, 60_000));
  };
}

function sync(): void {
  queued = false;
  const url = document.hidden ? null : liveUrl(wanted);
  if (url === null) close();
  else if (url !== openUrl) connect(url);
}

/** A busy page still goes live this soon. */
const IDLE_WITHIN_MS = 2_000;

/**
 * Components mount and unmount in groups: reconnect once per group, not once per component. It
 * waits for an idle moment, because figures that change while React is still attaching to the
 * page make it finish the rest in one long task.
 */
function queueSync(): void {
  if (queued) return;
  queued = true;
  if (typeof requestIdleCallback === "function")
    requestIdleCallback(sync, { timeout: IDLE_WITHIN_MS });
  else setTimeout(sync, 0);
}

export function follow(want: Wanted): () => void {
  if (typeof EventSource === "undefined") return () => {};
  if (!listening) {
    listening = true;
    document.addEventListener("visibilitychange", sync);
  }
  wanted.add(want);
  queueSync();
  return () => {
    wanted.delete(want);
    queueSync();
  };
}
