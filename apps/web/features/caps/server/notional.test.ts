import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SOL_MINT, USDC_MINT, USDT_MINT } from "@/features/trade/schema";
import { AppError } from "@/server/errors";
import {
  jupiterPrice,
  resetPriceCacheForTests,
  usdcNotional,
} from "./notional";

const prices = vi.hoisted(() => ({ freshPrices: vi.fn() }));
vi.mock("@/features/trade/server/prices", () => prices);

const price =
  (raw: string, decimals = 8) =>
  async () => ({ raw, decimals });
const code = async (run: () => Promise<unknown>) => {
  try {
    await run();
    return "ok";
  } catch (error) {
    return error instanceof AppError ? error.code : "other";
  }
};

describe("USDC notional (W3)", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetPriceCacheForTests();
    prices.freshPrices.mockReset();
  });

  it("reuses a just-observed SOL price for the next cap check", async () => {
    prices.freshPrices.mockResolvedValueOnce({
      prices: [{ mint: SOL_MINT, price: { raw: "10000000000", decimals: 8 } }],
    });
    expect(await jupiterPrice(SOL_MINT)).toEqual({
      raw: "10000000000",
      decimals: 8,
    });
    expect(await jupiterPrice(SOL_MINT)).toEqual({
      raw: "10000000000",
      decimals: 8,
    });
    expect(prices.freshPrices).toHaveBeenCalledOnce();
    expect(await usdcNotional(SOL_MINT, 100_000_000n, jupiterPrice)).toBe(
      10_000_000n,
    );
  });

  it("refuses a SOL order when the remembered price is older than 30 seconds and the lookup fails", async () => {
    vi.useFakeTimers();
    prices.freshPrices.mockResolvedValueOnce({
      prices: [{ mint: SOL_MINT, price: { raw: "10000000000", decimals: 8 } }],
    });
    expect(await jupiterPrice(SOL_MINT)).toEqual({
      raw: "10000000000",
      decimals: 8,
    });
    vi.advanceTimersByTime(30_001);
    prices.freshPrices.mockRejectedValue(new Error("429"));
    expect(await jupiterPrice(SOL_MINT)).toBeNull();
    vi.useRealTimers();
  });

  it("still refuses a SOL order when no current or recent price exists", async () => {
    prices.freshPrices.mockRejectedValue(new Error("down"));
    expect(await jupiterPrice(SOL_MINT)).toBeNull();
  });

  it("USDC counts 1:1 and never asks for a price", async () => {
    const never = async () => {
      throw new Error("no price call for USDC");
    };
    expect(await usdcNotional(USDC_MINT, 50_000_000n, never)).toBe(50_000_000n);
  });

  it("SOL and USDT are valued in bigint fixed-point, rounded up", async () => {
    // 0.5 SOL at $142.12345678 = $71.06172839 → 71061729 raw USDC (rounded up).
    expect(
      await usdcNotional(SOL_MINT, 500_000_000n, price("14212345678")),
    ).toBe(71_061_729n);
    expect(await usdcNotional(USDT_MINT, 1_000_000n, price("99980000"))).toBe(
      999_800n,
    );
    expect(await usdcNotional(USDT_MINT, 1n, price("1"))).toBe(1n);
  });

  it("no fresh price, a zero price or a failed lookup is refused, never guessed", async () => {
    expect(await code(() => usdcNotional(SOL_MINT, 1n, async () => null))).toBe(
      "TRADE_CAP_UNAVAILABLE",
    );
    expect(await code(() => usdcNotional(SOL_MINT, 1n, price("0")))).toBe(
      "TRADE_CAP_UNAVAILABLE",
    );
    expect(await code(() => usdcNotional(SOL_MINT, 1n, price("-5")))).toBe(
      "TRADE_CAP_UNAVAILABLE",
    );
    expect(
      await code(() =>
        usdcNotional(SOL_MINT, 1n, async () => {
          throw new Error("429");
        }),
      ),
    ).toBe("TRADE_CAP_UNAVAILABLE");
    expect(
      await code(() =>
        usdcNotional(
          "Unknown1111111111111111111111111111111111",
          1n,
          price("1"),
        ),
      ),
    ).toBe("TRADE_CAP_UNAVAILABLE");
  });

  it("never undervalues: notional × 10^(d+p) ≥ amount × price × 10^6 (property, bigint)", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.bigInt({ min: 0n, max: 10n ** 15n }),
        fc.bigInt({ min: 1n, max: 10n ** 13n }),
        async (amount, priceRaw) => {
          const notional = await usdcNotional(
            SOL_MINT,
            amount,
            price(priceRaw.toString()),
          );
          const exact = amount * priceRaw * 10n ** 6n;
          const scale = 10n ** 17n;
          expect(notional * scale >= exact).toBe(true);
          expect((notional - 1n) * scale < exact || notional === 0n).toBe(true);
        },
      ),
    );
  });
});
