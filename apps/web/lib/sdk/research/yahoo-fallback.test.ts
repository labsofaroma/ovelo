import { expect, test } from "vitest";
import { getStockResearch as loadResearch } from "./index";

const getStockResearch = (asset: unknown, options?: unknown) =>
  loadResearch(asset as never, options as never);

const now = Date.parse("2026-09-12T12:00:00Z");
const json = (value: unknown) => new Response(JSON.stringify(value));

test("asks Yahoo for the Hong Kong symbol when the issuer ticker has no suffix", async () => {
  const requests: string[] = [];
  const result = await getStockResearch(
    {
      mint: "11111111111111111111111111111111",
      symbol: "Z.AIx",
      underlyingSymbol: "2513",
      name: "Z.AI xStock",
      issuer: "xstocks",
      kind: "equity",
      underlyingMic: "XHKG",
    },
    {
      now: () => now,
      fetcher: async (input: unknown) => {
        const url = String(input);
        requests.push(url);
        if (url.includes("/chart/2513.HK"))
          return json({
            chart: {
              result: [
                {
                  meta: {
                    symbol: "2513.HK",
                    longName: "Z.AI Co., Ltd.",
                    fullExchangeName: "HKSE",
                    currency: "HKD",
                    instrumentType: "EQUITY",
                  },
                  timestamp: [1789045200, 1789131600],
                  indicators: {
                    quote: [
                      {
                        open: [50, 51],
                        high: [52, 53],
                        low: [49, 50],
                        close: [51, 52],
                        volume: [100, 120],
                      },
                    ],
                  },
                },
              ],
            },
          });
        if (url.includes("/finance/search"))
          return json({
            quotes: [
              {
                symbol: "2513.HK",
                longname: "Z.AI Co., Ltd.",
                quoteType: "EQUITY",
              },
            ],
            news: [],
          });
        return json({});
      },
    },
  );
  expect(requests.some((url) => url.includes("/chart/2513.HK"))).toBe(true);
  expect(requests.some((url) => url.includes("/chart/2513?"))).toBe(false);
  expect(result.profile?.name).toBe("Z.AI Co., Ltd.");
  expect(result.profile?.instrument).toBe("equity");
  expect(result.profile?.currency).toBe("HKD");
  expect(result.bars.length).toBeGreaterThan(0);
});

test("uses the dotted xStock ticker when the issuer code is not a Yahoo symbol", async () => {
  const requests: string[] = [];
  const result = await getStockResearch(
    {
      mint: "11111111111111111111111111111111",
      symbol: "BT.Ax",
      underlyingSymbol: "BTL",
      name: "BT Group xStock",
      issuer: "xstocks",
      kind: "equity",
      underlyingMic: "XLON",
    },
    {
      now: () => now,
      fetcher: async (input: unknown) => {
        const url = String(input);
        requests.push(url);
        if (url.includes("/chart/BT-A.L"))
          return json({
            chart: {
              result: [
                {
                  meta: {
                    symbol: "BT-A.L",
                    longName: "BT Group plc",
                    fullExchangeName: "LSE",
                    currency: "GBp",
                    instrumentType: "EQUITY",
                  },
                  timestamp: [1789045200, 1789131600],
                  indicators: {
                    quote: [
                      {
                        open: [180, 181],
                        high: [182, 183],
                        low: [179, 180],
                        close: [181, 182],
                        volume: [100, 120],
                      },
                    ],
                  },
                },
              ],
            },
          });
        if (url.includes("/chart/"))
          return new Response("missing", { status: 404 });
        if (url.includes("/finance/search") && url.includes("BT-A.L"))
          return json({
            quotes: [
              {
                symbol: "BT-A.L",
                longname: "BT Group plc",
                quoteType: "EQUITY",
              },
            ],
            news: [],
          });
        return json({ quotes: [], news: [] });
      },
    },
  );
  expect(requests.some((url) => url.includes("/chart/BT.L"))).toBe(true);
  expect(requests.some((url) => url.includes("/chart/BT-A.L"))).toBe(true);
  expect(result.profile?.name).toBe("BT Group plc");
  expect(result.profile?.currency).toBe("GBp");
  expect(result.bars.length).toBeGreaterThan(0);
});

test("asks Yahoo for Siemens Healthineers after dropping the exchange prefix", async () => {
  const requests: string[] = [];
  await getStockResearch(
    {
      mint: "11111111111111111111111111111111",
      symbol: "SHLx",
      underlyingSymbol: "XETR:SHLD",
      name: "Siemens Healthineers xStock",
      issuer: "xstocks",
      kind: "unknown",
      underlyingMic: "XETR",
    },
    {
      now: () => now,
      fetcher: async (input: unknown) => {
        requests.push(String(input));
        return json({ quotes: [], news: [], chart: { result: [] } });
      },
    },
  );
  expect(requests.some((url) => url.includes("/chart/SHL.DE"))).toBe(true);
  expect(requests.some((url) => url.includes("XETR"))).toBe(false);
});
