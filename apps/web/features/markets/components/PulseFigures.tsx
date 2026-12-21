"use client";

import { StatTile } from "@ovelo/ui";
import { Tick } from "../../live/components/Tick";
import { useLive } from "../../live/store";
import { formatCompactUsd, plural } from "../../shared/fixed";
import type { Pulse } from "../schema";
import { BreadthBar } from "./BreadthBar";

/** Breadth and totals: the server's snapshot first, then the live pulse. */
export function PulseFigures({ pulse: initial }: { pulse: Pulse }) {
  const pulse = useLive((state) => state.pulse) ?? initial;
  const priced = `${pulse.pricedAssets} of ${pulse.totalAssets}`;
  return (
    <>
      <BreadthBar pulse={pulse} />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label="Assets with a token price"
          value={<Tick text={priced} />}
        />
        <StatTile
          label={`24h token volume (${plural(pulse.volumeCoveredAssets, "asset")})`}
          value={
            pulse.volume24h ? (
              <Tick
                text={formatCompactUsd(pulse.volume24h)}
                value={pulse.volume24h}
              />
            ) : (
              "Unavailable"
            )
          }
        />
        <StatTile
          label="Tradable listings"
          value={<Tick text={String(pulse.tradableAssets)} />}
        />
      </div>
      <p className="text-caption text-muted">
        Breadth covers {plural(pulse.coveredAssets, "asset")} with 24h data out
        of {pulse.totalAssets}. Movers exclude listings with under $1,000 pool
        liquidity or a token price more than 15% away from the underlying share.
      </p>
    </>
  );
}
