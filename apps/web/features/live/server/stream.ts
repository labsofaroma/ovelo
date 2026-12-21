import "server-only";
import type { LiveMessage, LiveQuery } from "../schema";
import { liveFeed, type LiveFeed } from "./feed";

/** Under Cloudflare's 100 s idle limit. */
const HEARTBEAT_MS = 20_000;
/** A stream ends here and the browser reconnects, which rereads the catalog snapshot. */
export const STREAM_MS = 4 * 60_000;
/** Unread events a slow client may queue before it is dropped (it reconnects when it can). */
const MAX_QUEUED = 20;

/** Server-Sent Events for one page. Throws AppError before any byte when the feed is full. */
export function openLiveStream(
  query: LiveQuery,
  ip: string,
  signal: AbortSignal,
  feed: LiveFeed = liveFeed(),
): Response {
  const encoder = new TextEncoder();
  let end = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let open = true;
      let unsubscribe = () => {};
      const write = (text: string) => {
        if (!open) return;
        if ((controller.desiredSize ?? 0) < -MAX_QUEUED) return end();
        controller.enqueue(encoder.encode(text));
      };
      end = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        clearTimeout(lifetime);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already cancelled by the client.
        }
      };
      const heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);
      const lifetime = setTimeout(() => end(), STREAM_MS);
      heartbeat.unref?.();
      lifetime.unref?.();
      write("retry: 3000\n\n");
      try {
        unsubscribe = feed.subscribe(
          query,
          ip,
          (message: LiveMessage) =>
            write(`data: ${JSON.stringify(message)}\n\n`),
          () => end(),
        );
      } catch (error) {
        open = false;
        clearInterval(heartbeat);
        clearTimeout(lifetime);
        throw error;
      }
      if (!open) unsubscribe();
      signal.addEventListener("abort", () => end(), { once: true });
      if (signal.aborted) end();
    },
    cancel() {
      end();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform: compression (Next's or the edge's) would hold events back.
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
