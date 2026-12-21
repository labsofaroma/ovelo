import { afterEach, describe, expect, it, vi } from "vitest";
import { mint } from "../test/fixtures";

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));
const { getHasPool } = await import("./pools");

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
