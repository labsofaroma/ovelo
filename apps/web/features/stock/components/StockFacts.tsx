import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import {
  ISSUER_LABEL,
  PRICE_SOURCE_LABEL,
  REFERENCE_SOURCE_LABEL,
} from "../../markets/labels";
import type { MarketRow } from "../../markets/schema";
import type { ResearchView } from "../schema";
import { BrandLogos } from "../../shared/components/BrandLogo";

const KIND = {
  equity: "Equity",
  etf: "ETF",
  "pre-ipo": "Pre-IPO",
  unknown: "Unclassified",
} as const;

const linkClass =
  "focus-ring inline-flex w-fit items-center gap-1.5 rounded-full text-caption font-medium text-ink underline-offset-4 hover:underline";

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      <BrandLogos text={children} />
      {children}
      <ExternalLink aria-hidden="true" className="size-3" />
    </a>
  );
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-caption">
      <dt className="text-muted">{label}</dt>
      <dd className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
        {children}
      </dd>
    </div>
  );
}

/** Token facts: the mint, asset type and every source behind the page's numbers. */
export function StockFacts({
  row,
  research,
}: {
  row: MarketRow;
  research: ResearchView | null;
}) {
  const priceSource = row.priceSource
    ? PRICE_SOURCE_LABEL[row.priceSource]
    : null;
  return (
    <section
      aria-labelledby="facts-title"
      data-slot="section"
      className="rounded-panel border border-line bg-surface px-5 pt-4 pb-3 text-ink edge-highlight"
    >
      <h2 id="facts-title" className="font-display text-body font-medium">
        Token facts
      </h2>
      <dl className="mt-1 flex flex-col divide-y divide-line">
        <div className="flex flex-col gap-1 py-2 text-caption">
          <dt className="text-muted">
            {row.verified ? "Verified mainnet mint" : "Mainnet mint"}
          </dt>
          <dd className="flex flex-col gap-1.5">
            <code className="font-mono text-ink [overflow-wrap:anywhere]">
              {row.mint}
            </code>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <SourceLink href={`https://solscan.io/token/${row.mint}`}>
                View on Solscan
              </SourceLink>
              <SourceLink href={row.sourceUrl}>
                {`${ISSUER_LABEL[row.issuer]} catalog`}
              </SourceLink>
            </span>
          </dd>
        </div>
        <FactRow label="Asset type">
          {
            KIND[
              row.kind === "unknown" && research?.profile?.instrument
                ? research.profile.instrument
                : row.kind
            ]
          }
        </FactRow>
        <FactRow label="Token price source">
          <span className="inline-flex items-center gap-1.5">
            <BrandLogos text={priceSource} />
            {priceSource ?? "Not observed"}
          </span>
        </FactRow>
        {row.reference ? (
          <FactRow label="Share reference source">
            <span className="inline-flex items-center gap-1.5">
              <BrandLogos text={REFERENCE_SOURCE_LABEL[row.reference.source]} />
              {REFERENCE_SOURCE_LABEL[row.reference.source]}
            </span>
          </FactRow>
        ) : null}
        {research?.sources.length ? (
          <FactRow label="Research sources">
            {research.sources.map((source) => (
              <SourceLink key={source.url} href={source.url}>
                {source.name}
              </SourceLink>
            ))}
          </FactRow>
        ) : null}
      </dl>
    </section>
  );
}
