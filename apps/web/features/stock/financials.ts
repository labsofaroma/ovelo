import type { ResearchView } from "./schema";

export type Fundamental = ResearchView["fundamentals"][number];

export interface FinancialsTable {
  period: Fundamental["period"];
  /** Period end dates that were reported, newest first. */
  periodEnds: string[];
  /** One row per statement item; a period with no reported value is null, never filled in. */
  rows: { id: string; label: string; cells: (Fundamental | null)[] }[];
}

/** Reported values as item × period tables, annual first. Periods with no items are left out. */
export function financialsTables(items: Fundamental[]): FinancialsTable[] {
  return (["annual", "quarterly"] as const).flatMap((period) => {
    const reported = items.filter((item) => item.period === period);
    if (!reported.length) return [];
    const periodEnds = [...new Set(reported.map((item) => item.periodEnd))]
      .sort()
      .reverse();
    const ids = [...new Set(reported.map((item) => item.id))];
    const rows = ids.map((id) => {
      const own = reported.filter((item) => item.id === id);
      return {
        id,
        label: own[0]!.label,
        cells: periodEnds.map(
          (end) => own.find((item) => item.periodEnd === end) ?? null,
        ),
      };
    });
    return [{ period, periodEnds, rows }];
  });
}
