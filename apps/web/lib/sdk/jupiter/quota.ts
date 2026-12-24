/**
 * Who may spend Jupiter's small request quota. Swap, Price and Token requests share one window per
 * account (10 requests per 10 s on the free plan) and more keys do not add to it, so buy quotes
 * come first: the catalog refresh leaves QUOTE_RESERVE requests of every keyed window unspent, and
 * it and the live feed pause while a quote is being built. Per process, on globalThis so separate
 * route bundles share it.
 */
export const QUOTE_RESERVE = 4;

const KEY = "__oveloJupiterQuotes";
type Slot = { active: number };
function slot(): Slot {
  const shared = globalThis as unknown as Record<string, Slot | undefined>;
  return (shared[KEY] ??= { active: 0 });
}

/** True while at least one quote is asking Jupiter for a route. */
export function quoteInProgress(): boolean {
  return slot().active > 0;
}

/** Run a quote's Jupiter work with background requests paused. */
export async function withQuotePriority<T>(run: () => Promise<T>): Promise<T> {
  const state = slot();
  state.active += 1;
  try {
    return await run();
  } finally {
    state.active -= 1;
  }
}
