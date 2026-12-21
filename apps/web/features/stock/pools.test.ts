import { afterEach, describe, expect, it, vi } from "vitest";
import { mint } from "../test/fixtures";

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));
const { getHasPool, getMintsWithoutPool } = await import("./pools");

const respond = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
afterEach(() => vi.unstubAllGlobals());

describe("getHasPool", () => {
  it("is true with a pool and false with an empty list", async () => {
    respond([{ pairAddress: "pool" }]);
    expect(await getHasPool(mint(1))).toBe(true);
    respond([]);
    expect(await getHasPool(mint(1))).toBe(false);
  });

  it("is unknown, never 'no pool', on an error or an unexpected shape", async () => {
    respond([], 429);
    expect(await getHasPool(mint(1))).toBeNull();
    respond({ error: "x" });
    expect(await getHasPool(mint(1))).toBeNull();
  });
});

describe("getMintsWithoutPool", () => {
  it("returns the mints DexScreener lists no pool for", async () => {
    respond([{ baseToken: { address: mint(1) } }]);
    expect([...(await getMintsWithoutPool([mint(1), mint(2)]))]).toEqual([
      mint(2),
    ]);
  });

  it("asks in batches of 30, and a failed batch claims nothing", async () => {
    const mints = Array.from({ length: 31 }, (_, i) => mint(i + 1));
    const sizes: number[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const size = url.split("/").at(-1)!.split(",").length;
        sizes.push(size);
        return new Response("[]", { status: size === 30 ? 429 : 200 });
      }),
    );
    expect((await getMintsWithoutPool(mints)).size).toBe(1);
    expect(sizes).toEqual([30, 1]);
  });
});
