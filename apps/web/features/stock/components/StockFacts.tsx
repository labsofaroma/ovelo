import { Section } from "@ovelo/ui";
import { ExternalLink } from "lucide-react";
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
  "focus-ring inline-flex w-fit items-center gap-1.5 rounded-full text-small font-medium text-ink underline-offset-4 hover:underline";

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      <BrandLogos text={children} />
      {children}
      <ExternalLink aria-hidden="true" className="size-3" />
    </a>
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
    <Section
      title="Token facts"
      description="What you would hold, where it trades and where these numbers come from."
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 rounded-tile border border-line bg-raised p-4">
          <span className="text-caption font-medium text-muted">
            {row.verified ? "Verified mainnet mint" : "Mainnet mint"}
          </span>
          <code className="font-mono text-small text-ink [overflow-wrap:anywhere]">
            {row.mint}
          </code>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
            <SourceLink href={`https://solscan.io/token/${row.mint}`}>
              View on Solscan
            </SourceLink>
            <SourceLink href={row.sourceUrl}>
              {`${ISSUER_LABEL[row.issuer]} catalog`}
            </SourceLink>
          </div>
        </div>

        <dl className="flex flex-col divide-y divide-line rounded-tile border border-line px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-small">
            <dt className="text-muted">Asset type</dt>
            <dd className="text-ink">{KIND[row.kind]}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-small">
            <dt className="text-muted">Token price source</dt>
            <dd className="inline-flex items-center gap-1.5 text-ink">
              <BrandLogos text={priceSource} />
              {priceSource ?? "Not observed"}
            </dd>
          </div>
          {row.reference ? (
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-small">
              <dt className="text-muted">Share reference source</dt>
              <dd className="inline-flex items-center gap-1.5 text-ink">
                <BrandLogos
                  text={REFERENCE_SOURCE_LABEL[row.reference.source]}
                />
                {REFERENCE_SOURCE_LABEL[row.reference.source]}
              </dd>
            </div>
          ) : null}
          {research?.sources.length ? (
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-small">
              <dt className="text-muted">Research sources</dt>
              <dd className="flex flex-wrap gap-x-4 gap-y-1">
                {research.sources.map((source) => (
                  <SourceLink key={source.url} href={source.url}>
                    {source.name}
                  </SourceLink>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </Section>
  );
}
