import { describe, expect, it } from "vitest";
import { sharePlotPoints, tokenPlotPoints } from "./chart-points";

describe("chart points", () => {
  it("turns ISO share closes into strictly rising calendar days", () => {
    expect(
      sharePlotPoints([
        {
          date: "2026-12-21T14:30:00.000Z",
          close: { raw: "1800000", decimals: 4 },
        },
        {
          date: "2026-12-21T20:00:00.000Z",
          close: { raw: "1810000", decimals: 4 },
        },
        {
          date: "2026-12-22T14:30:00.000Z",
          close: { raw: "1820000", decimals: 4 },
        },
      ]),
    ).toEqual([
      { time: "2026-12-21", value: 181 },
      { time: "2026-12-22", value: 182 },
    ]);
  });

  it("keeps token closes strictly rising by the second", () => {
    expect(
      tokenPlotPoints([
        { t: 1_000, c: { raw: "1000000", decimals: 6 } },
        { t: 1_400, c: { raw: "1100000", decimals: 6 } },
        { t: 2_000, c: { raw: "1200000", decimals: 6 } },
      ]),
    ).toEqual([
      { time: 1, value: 1.1 },
      { time: 2, value: 1.2 },
    ]);
  });
});
