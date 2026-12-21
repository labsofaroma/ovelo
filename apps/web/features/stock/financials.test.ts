import { describe, expect, it } from "vitest";
import { financialsTables, type Fundamental } from "./financials";

const item = (
  id: string,
  period: Fundamental["period"],
  periodEnd: string,
): Fundamental => ({
  id,
  label: id,
  period,
  periodEnd,
  unit: "USD",
  value: { units: "1", decimals: 0 } as unknown as Fundamental["value"],
  sourceUrl: "https://example.test/f",
});

describe("financialsTables", () => {
  it("pivots to item × period, newest first, and leaves gaps empty", () => {
    const items = [
      item("income-q", "quarterly", "2026-07-31"),
      item("income", "annual", "2025-01-31"),
      item("income", "annual", "2026-01-31"),
      item("debt", "annual", "2026-01-31"),
    ];
    const [annual, quarterly] = financialsTables(items);
    expect(annual!.periodEnds).toEqual(["2026-01-31", "2025-01-31"]);
    expect(annual!.rows.map((r) => r.cells)).toEqual([
      [items[2], items[1]],
      [items[3], null],
    ]);
    expect(quarterly!.rows[0]!.cells).toEqual([items[0]]);
  });

  it("has no table for a period with nothing reported", () => {
    expect(financialsTables([])).toEqual([]);
    expect(financialsTables([item("a", "annual", "2026-01-31")])).toHaveLength(
      1,
    );
  });
});
