import "server-only";
import { unstable_cache } from "next/cache";
import { issuerTicker } from "@/lib/sdk/research/yahoo-symbol";
import { getStockResearch } from "@/lib/sdk/research/service";
import type { ResearchAsset } from "@/lib/sdk/research/types";
import { MIN_CHART_CLOSES, type TokenCandle } from "../markets/chart-ranges";
import { getTokenChart } from "../markets/chart-server";
import { getAsset, type AssetLookup } from "../markets/server";
import type { MarketRow } from "../markets/schema";
import {
  load,
  offlineFetch,
  upstreamOutageSimulated,
  type Loaded,
} from "../shared/upstream";
import { toResearchView } from "./normalize";
import {
  researchViewSchema,
  symbolParamSchema,
  type ResearchView,
} from "./schema";

/** Data-cache tags: all research, or one asset's (`v1:research:<mint>`). */
export const RESEARCH_TAG = "v1:research";
export const researchTag = (mint: string) => `${RESEARCH_TAG}:${mint}`;
export const RESEARCH_REVALIDATE_SECONDS = 300;

function researchAsset(row: MarketRow): ResearchAsset {
  return {
    mint: row.mint,
    symbol: row.symbol,
    underlyingSymbol: issuerTicker(row.underlyingSymbol, row.underlyingMic),
    name: row.name,
    kind: row.kind,
    issuer: row.issuer,
    underlyingMic: row.underlyingMic ?? null,
  };
}

/** Uncached loader (exported for tests): lib/sdk research → zod-validated view. */
export async function fetchResearchView(
  asset: ResearchAsset,
  fetcher?: typeof fetch,
): Promise<ResearchView> {
  const research = await getStockResearch(asset, fetcher ? { fetcher } : {});
  return toResearchView(research);
}

function cachedResearch(asset: ResearchAsset): Promise<ResearchView> {
  return unstable_cache(
    () => fetchResearchView(asset),
    [
      "v1-research-view",
      "2",
      asset.mint,
      asset.symbol,
      asset.underlyingSymbol,
      asset.underlyingMic ?? "",
    ],
    {
      tags: [RESEARCH_TAG, researchTag(asset.mint)],
      revalidate: RESEARCH_REVALIDATE_SECONDS,
    },
  )();
}

export async function getResearch(
  row: MarketRow,
): Promise<Loaded<ResearchView>> {
  const asset = researchAsset(row);
  return load(`research:${row.symbol}`, async () =>
    researchViewSchema.parse(
      upstreamOutageSimulated()
        ? await fetchResearchView(asset, offlineFetch)
        : await cachedResearch(asset),
    ),
  );
}

export type StockPage =
  | {
      state: "ok";
      lookup: Extract<AssetLookup, { state: "ok" }>;
      research: Loaded<ResearchView>;
      /** Jupiter closes for the token chart. Null when too few were observed. */
      chart: TokenCandle[] | null;
    }
  | { state: "not-found" }
  | Extract<AssetLookup, { state: "unavailable" }>;

/**
 * Everything the stock page needs. An invalid segment is "not-found" (404), not an error.
 * Research failing is NOT a page failure: the token listing still renders with its own sources.
 */
export async function getStockPage(segment: string): Promise<StockPage> {
  const parsed = symbolParamSchema.safeParse(segment);
  if (!parsed.success) return { state: "not-found" };
  const lookup = await getAsset(parsed.data);
  if (lookup.state !== "ok") return lookup;
  const [research, chart] = await Promise.all([
    getResearch(lookup.row),
    getTokenChart(lookup.row.mint, "1d").catch(() => []),
  ]);
  return {
    state: "ok",
    lookup,
    research,
    chart: chart.length >= MIN_CHART_CLOSES ? chart : null,
  };
}
