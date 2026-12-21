"use client";

import { Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from "@ovelo/ui";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import {
  CHART_PROVIDERS,
  type ChartProvider,
  type ChartProviderId,
} from "../token-charts";
import { BrandLogo } from "../../shared/components/BrandLogo";

/** The frame covers a skeleton until the provider's document has loaded. */
function ChartFrame({
  provider,
  mint,
  symbol,
}: {
  provider: ChartProvider;
  mint: string;
  symbol: string;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative h-full overflow-hidden rounded-tile border border-line bg-bg">
      {loaded ? null : (
        <Skeleton className="absolute inset-0 size-full rounded-none" />
      )}
      {/* Sandboxed without allow-top-navigation: the provider can never move the wallet page. */}
      <iframe
        data-third-party-chart={provider.id}
        src={provider.embedUrl(mint)}
        title={`${symbol} token chart by ${provider.label}`}
        onLoad={() => setLoaded(true)}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="strict-origin"
        allow="fullscreen"
        className="absolute inset-0 size-full border-0"
      />
    </div>
  );
}

/**
 * Live chart of the tradable token, from DexScreener or GMGN. Only the selected provider's frame
 * is mounted, so the other one receives no request until it is chosen.
 */
export function TokenChart({ mint, symbol }: { mint: string; symbol: string }) {
  const [active, setActive] = useState<ChartProviderId>("dexscreener");
  const provider =
    CHART_PROVIDERS.find((p) => p.id === active) ?? CHART_PROVIDERS[0];
  return (
    <section
      aria-label={`${symbol} token chart`}
      data-tour="chart"
      className="flex min-w-0 flex-col rounded-panel border border-line bg-surface p-3 edge-highlight md:p-4"
    >
      <Tabs
        value={active}
        onValueChange={(value) => setActive(value as ChartProviderId)}
        className="flex flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Chart provider">
            {CHART_PROVIDERS.map((p) => (
              <TabsTrigger
                key={p.id}
                value={p.id}
                className="inline-flex items-center gap-2"
              >
                <BrandLogo brand={p.id} />
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <a
            href={provider.pageUrl(mint)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-caption font-medium text-ink underline-offset-4 hover:underline focus-ring"
          >
            <BrandLogo brand={provider.id} size={14} />
            Open on {provider.label}
            <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        </div>
        {CHART_PROVIDERS.map((p) => (
          <TabsContent
            key={p.id}
            value={p.id}
            className="h-[26rem] pt-3 md:h-[30rem]"
          >
            <ChartFrame provider={p} mint={mint} symbol={symbol} />
          </TabsContent>
        ))}
      </Tabs>
      <details className="px-1 pt-3 text-caption text-muted">
        <summary className="w-fit cursor-pointer rounded-badge focus-ring">
          Chart and data by {provider.label}, a third party. It can differ from
          your quote.
        </summary>
        <p className="pt-2">
          It covers the token’s Solana pools, so it can be empty for a token
          with no pool there. Some tokens also carry an onchain amount
          multiplier (for example after a split); a chart that does not apply it
          shows a different price per token.
        </p>
      </details>
    </section>
  );
}
