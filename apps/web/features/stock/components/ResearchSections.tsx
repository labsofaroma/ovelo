import {
  Callout,
  Section,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@ovelo/ui";
import type { ReactNode } from "react";
import { AsOf } from "../../shared/components/AsOf";
import { STALE_AFTER_MS } from "../../shared/freshness";
import type { Loaded } from "../../shared/upstream";
import type { ResearchView } from "../schema";
import { NewsList } from "./NewsList";
import { PriceChartLazy } from "./PriceChartLazy";
import {
  EventsPanel,
  FinancialsPanel,
  OverviewPanel,
  TechnicalsPanel,
} from "./ResearchPanels";

function ResearchAsOf({ data }: { data: ResearchView }) {
  return (
    <AsOf
      observedAt={data.asOf}
      source={data.sources.map((s) => s.name).join(", ") || null}
      staleAfterMs={STALE_AFTER_MS.research}
      label="Research observed"
    />
  );
}

function ResearchWarnings({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <div role="status">
      <Callout tone="warning" title="Some research is missing">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-caption">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </Callout>
    </div>
  );
}

/**
 * Daily closes of the underlying share, standing in the main chart slot when the token has no
 * chart. `note` says why.
 */
export function PriceHistory({
  data,
  underlyingSymbol,
  note,
}: {
  data: ResearchView;
  underlyingSymbol: string;
  note: string;
}) {
  return (
    <Section eyebrow="Underlying share" title="Price history">
      <div className="flex flex-col gap-4">
        <p className="text-small text-muted">{note}</p>
        <PriceChartLazy
          closes={data.closes}
          symbol={underlyingSymbol}
          currency={data.profile?.currency}
          tall
        />
        <ResearchAsOf data={data} />
      </div>
    </Section>
  );
}

/**
 * Company research in one card, one tab per subject. Server-rendered: every panel stays in the
 * HTML (`keepMounted`), so switching tabs loads nothing.
 */
export function ResearchSections({
  research,
  underlyingSymbol,
  showHistory = true,
}: {
  research: Loaded<ResearchView>;
  underlyingSymbol: string;
  /** False when the page already shows PriceHistory in its main chart slot. */
  showHistory?: boolean;
}) {
  if (research.state === "unavailable")
    return (
      <Section title={`Company research: ${underlyingSymbol}`}>
        <Callout tone="danger" title="Company research is unavailable">
          Research providers could not be reached. The token data on this page
          is unaffected. {research.error.message}
        </Callout>
      </Section>
    );

  const data = research.data;
  const tabs: { id: string; label: string; note: string; body: ReactNode }[] = [
    {
      id: "overview",
      label: "Overview",
      note: `The company behind ${underlyingSymbol}.`,
      body: <OverviewPanel research={data} />,
    },
    ...(showHistory
      ? [
          {
            id: "history",
            label: "Share price",
            note: `Daily closes of ${underlyingSymbol}, the underlying share. A token’s rights, price and liquidity can differ from the share.`,
            body: data.closes.length ? (
              <PriceChartLazy
                closes={data.closes}
                symbol={underlyingSymbol}
                currency={data.profile?.currency}
              />
            ) : (
              <p className="text-small text-muted">
                No daily closes were observed.
              </p>
            ),
          },
        ]
      : []),
    {
      id: "technicals",
      label: "Technicals",
      note: "Computed from daily closes of the underlying share, not the token. Not a recommendation.",
      body: <TechnicalsPanel research={data} />,
    },
    {
      id: "financials",
      label: "Financials",
      note: "As reported by the company; not the token’s market value. Each value links to its source.",
      body: <FinancialsPanel research={data} />,
    },
    {
      id: "events",
      label: "Events",
      note: "Reported dividends, splits and filings, each linked to its source.",
      body: <EventsPanel research={data} />,
    },
    {
      id: "news",
      label: "News",
      note: "Recent headlines about the company.",
      body: <NewsList news={data.news} />,
    },
  ];
  return (
    <section
      aria-label={`Company research: ${underlyingSymbol}`}
      data-slot="section"
      className="flex min-w-0 flex-col gap-4 rounded-panel border border-line bg-surface p-4 text-ink edge-highlight md:p-5"
    >
      <Tabs defaultValue="overview">
        <TabsList aria-label="Company research">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} keepMounted className="pt-4">
            <h2 className="sr-only">{tab.label}</h2>
            <p className="pb-4 text-small text-muted">{tab.note}</p>
            {tab.body}
          </TabsContent>
        ))}
      </Tabs>
      <ResearchWarnings warnings={data.warnings} />
      <div className="border-t border-line pt-3">
        <ResearchAsOf data={data} />
      </div>
    </section>
  );
}
