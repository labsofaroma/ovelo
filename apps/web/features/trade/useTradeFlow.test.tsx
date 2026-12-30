// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PENDING_TRADE_KEY } from "./flow";
import type { TradeRecordView } from "./schema";
import { useTradeFlow, type TradeTarget } from "./useTradeFlow";

/** What the ticket does when the wallet has signed but the submit reply never arrives. */
const signer = vi.hoisted(() => ({
  address: "4Nd1mYQzvgp7uVDYiHn9wrpTkMtZpZyV9pR9ZJ2q5vPz",
  supportedTransactionVersions: [0],
  signTransactions: async (unsigned: readonly string[]) =>
    unsigned.map(() => "c2lnbmVk"),
}));
vi.mock("../wallet/context", () => ({ useSigner: () => signer }));

const target: TradeTarget = { kind: "spot", mint: "M" };
const quoteBody = () => ({
  requestId: "quoted",
  authorization: "auth",
  transactions: ["dHg="],
  mode: "single",
  transactionVersion: 0,
  expiresAt: Date.now() + 60_000,
  lastValidBlockHeight: 1,
  quote: {
    kind: "spot",
    basketId: null,
    source: "Jupiter",
    quotedAt: new Date().toISOString(),
    inputMint: "U",
    inputSymbol: "USDC",
    inputDecimals: 6,
    inAmount: "50000000",
    maxDebit: "50000050",
    slippageBps: 100,
    legs: [
      {
        mint: "M",
        symbol: "AAPLx",
        decimals: 8,
        weightBps: 10_000,
        inputAmount: "50000000",
        outAmount: "1",
        minimumAmount: "1",
        priceImpactPct: null,
        hops: 1,
        tx: 0,
      },
    ],
    fees: {
      baseFeeLamports: "5000",
      priorityFeeLamports: "0",
      tipLamports: "0",
      platformFeeBps: 0,
    },
    unitsConsumed: 1,
    atomicityWarning: null,
  },
});
const record = (status: TradeRecordView["status"]): TradeRecordView => ({
  id: "refreshed",
  status,
  mode: "single",
  signatures: ["sig"],
  bundleId: null,
  submittedAt: "t",
  updatedAt: "t",
  slot: null,
  error: null,
});

/** Answers each trade route; `submit` and `status` are what each test varies. */
function serve(routes: {
  submit: () => Response | Promise<Response>;
  status?: () => Response;
  refresh?: () => Response | Promise<Response>;
}) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const route = url.split("/").at(-1)!;
      calls.push(route);
      if (route === "quote") return Response.json(quoteBody());
      if (route === "refresh")
        return routes.refresh
          ? routes.refresh()
          : Response.json({ ...quoteBody(), requestId: "refreshed" });
      if (route === "submit") return routes.submit();
      return routes.status!();
    }),
  );
  return calls;
}

async function signOrder() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useTradeFlow(target), { wrapper });
  await act(() => hook.result.current.quote({ amount: "50", inputMint: "U" }));
  expect(hook.result.current.state.step).toBe("review");
  await act(() => hook.result.current.sign());
  return hook;
}

beforeEach(() => window.sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useTradeFlow: the submit reply is lost", () => {
  it.each([
    ["the connection drops", () => Promise.reject(new TypeError("failed"))],
    ["a proxy answers 502", () => new Response("<html>", { status: 502 })],
  ])("%s: tracks the signed trade to its result", async (_, submit) => {
    let status: TradeRecordView["status"] = "pending";
    const calls = serve({
      submit,
      status: () => Response.json(record(status)),
    });
    const { result } = await signOrder();
    expect(result.current.state).toMatchObject({
      step: "confirming",
      tradeId: "refreshed",
    });
    // Trying to buy again cannot sign a second order while the first one can still land.
    await act(() => result.current.quote({ amount: "50", inputMint: "U" }));
    await act(() => result.current.sign());
    expect(result.current.state).toMatchObject({ tradeId: "refreshed" });
    expect(calls.filter((call) => call === "submit")).toHaveLength(1);
    status = "confirmed";
    await waitFor(
      () =>
        expect(result.current.state).toMatchObject({
          step: "done",
          outcome: "confirmed",
        }),
      { timeout: 5_000 },
    );
    expect(window.sessionStorage.getItem(PENDING_TRADE_KEY)).toBeNull();
  });

  it("an order the server never stored unlocks the ticket", async () => {
    serve({
      submit: () => Promise.reject(new TypeError("failed")),
      status: () =>
        Response.json({ code: "NOT_FOUND", message: "x" }, { status: 404 }),
    });
    const { result } = await signOrder();
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        step: "error",
        error: { code: "NOT_FOUND" },
      }),
    );
    expect(window.sessionStorage.getItem(PENDING_TRADE_KEY)).toBeNull();
  });

  it("a refusal, or a failure before the wallet signs, is an error and is not tracked", async () => {
    const refused = serve({
      submit: () =>
        Response.json(
          { code: "DAILY_CAP_EXCEEDED", message: "cap" },
          { status: 409 },
        ),
    });
    const first = await signOrder();
    expect(first.result.current.state).toMatchObject({
      step: "error",
      error: { code: "DAILY_CAP_EXCEEDED" },
    });
    expect(refused).toEqual(["quote", "refresh", "submit"]);
    first.unmount();

    const unsigned = serve({
      submit: () => Response.json(record("pending")),
      refresh: () => Promise.reject(new TypeError("failed")),
    });
    const second = await signOrder();
    expect(second.result.current.state).toMatchObject({
      step: "error",
      error: { code: "NETWORK" },
    });
    expect(unsigned).toEqual(["quote", "refresh"]);
  });
});
