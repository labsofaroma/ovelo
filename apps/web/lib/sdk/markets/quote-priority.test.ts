import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { QUOTE_RESERVE, withQuotePriority } from "../jupiter/quota";
import { request } from "./http";

const URL_KEYED = "https://api.jup.ag/price/v3?ids=a";

beforeEach(() => {
  vi.useFakeTimers();
  (globalThis as Record<string, unknown>).__oveloJupiterGate = undefined;
});
afterEach(() => {
  vi.useRealTimers();
  (globalThis as Record<string, unknown>).__oveloJupiterGate = undefined;
});

function provider(remaining: number) {
  const calls: number[] = [];
  const fetcher = async () => {
    calls.push(Date.now());
    return new Response("{}", {
      headers: {
        "x-ratelimit-remaining": String(remaining),
        "x-ratelimit-reset": String(Date.now() / 1_000 + 8),
      },
    });
  };
  return { calls, options: { jupiterApiKey: "k", fetcher } };
}

test("a refresh leaves the quote reserve of a keyed window unspent", async () => {
  const { calls, options } = provider(QUOTE_RESERVE);
  await request(URL_KEYED, options);
  const second = request(URL_KEYED, options);
  await vi.advanceTimersByTimeAsync(7_000);
  expect(calls).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1_500);
  await second;
  expect(calls).toHaveLength(2);
});

test("above the reserve a refresh keeps going", async () => {
  const { calls, options } = provider(QUOTE_RESERVE + 1);
  await request(URL_KEYED, options);
  await request(URL_KEYED, options);
  expect(calls).toHaveLength(2);
});

test("a refresh pauses while a quote is being built", async () => {
  const { calls, options } = provider(9);
  let finish = () => {};
  const quote = withQuotePriority(
    () => new Promise<void>((resolve) => (finish = resolve)),
  );
  const refresh = request(URL_KEYED, options);
  await vi.advanceTimersByTimeAsync(3_000);
  expect(calls).toHaveLength(0);
  finish();
  await quote;
  await vi.advanceTimersByTimeAsync(300);
  await refresh;
  expect(calls).toHaveLength(1);
});
