import { Section, Tabs, TabsContent, TabsList, TabsTrigger } from "@ovelo/ui";
import { LiveFeed } from "../../live/components/LiveFeed";
import { LiveStatus } from "../../live/components/LiveStatus";
import { AsOf } from "../../shared/components/AsOf";
import { STALE_AFTER_MS } from "../../shared/freshness";
import type { MarketsView, Pulse } from "../schema";
import { MoverCards } from "./MoverCards";
import { PulseFigures } from "./PulseFigures";

const RANKINGS = [
  { id: "topVolume", label: "Most traded" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
] as const;

/**
 * Observed token-market movers and breadth across the catalog (lib/sdk `getMarketPulse`). Not an
 * index and not a sentiment score: every count says how many assets it covers. The server renders
 * the snapshot; the cards and figures then follow the live feed (features/live).
 */
export function PulseStrip({ view }: { view: MarketsView }) {
  const { pulse } = view;
  const rowsBySymbol = new Map(view.rows.map((row) => [row.symbol, row]));
  // Only the ranked rows cross to the browser, never the whole catalog.
  const rowsOf = (movers: Pulse["gainers"]) =>
    movers.flatMap((mover) => rowsBySymbol.get(mover.symbol) ?? []);
  return (
    <Tabs defaultValue="topVolume">
      <LiveFeed pulse />
      <Section
        eyebrow="Last 24 hours"
        title="Market pulse"
        description="The most traded and fastest moving tokenized stocks, observed on Solana token markets."
        actions={
          <TabsList aria-label="Rank movers by">
            {RANKINGS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        }
      >
        <div className="flex flex-col gap-6">
          {RANKINGS.map(({ id }) => (
            <TabsContent key={id} value={id} className="pt-0">
              <MoverCards
                ranking={id}
                movers={pulse[id]}
                rows={rowsOf(pulse[id])}
                empty="No asset met the liquidity filter."
              />
            </TabsContent>
          ))}
          <div className="flex flex-col gap-5 border-t border-line pt-5">
            <PulseFigures pulse={pulse} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <LiveStatus />
              <AsOf
                observedAt={view.asOf}
                source={view.sources.join(", ") || null}
                staleAfterMs={STALE_AFTER_MS.snapshot}
              />
            </div>
          </div>
        </div>
      </Section>
    </Tabs>
  );
}
