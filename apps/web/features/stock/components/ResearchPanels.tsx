import {
  Badge,
  EmptyState,
  StatTile,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ovelo/ui";
import { ArrowUpRight } from "lucide-react";
import { AsOf } from "../../shared/components/AsOf";
import {
  formatCompactUsd,
  formatUnitsText,
  formatSharePrice,
} from "../../shared/fixed";
import { formatDay, STALE_AFTER_MS } from "../../shared/freshness";
import { textLink } from "../../shared/styles";
import { financialsTables, type Fundamental } from "../financials";
import type { ResearchView } from "../schema";
import { ResearchRange } from "./ResearchRange";

/** A linked line in the events and news lists. */
export const listRow =
  "focus-ring -mx-2 flex items-center gap-4 rounded-control px-2 py-3 transition-colors motion-fast hover:bg-raised";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-tile border border-line bg-raised px-3 py-2.5">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-small font-medium text-ink [overflow-wrap:anywhere]">
        {value ?? "Not reported"}
      </dd>
    </div>
  );
}

export function OverviewPanel({ research }: { research: ResearchView }) {
  const { profile } = research;
  if (!profile) return <EmptyState title="No company profile was found." />;
  return (
    <div className="flex flex-col gap-4">
      {profile.description ? (
        <p className="text-small leading-body text-ink">
          {profile.description}
        </p>
      ) : null}
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
        <Fact label="Exchange" value={profile.exchange} />
        <Fact label="Sector" value={profile.sector} />
        <Fact label="Industry" value={profile.industry} />
        <Fact label="Currency" value={profile.currency} />
        <Fact
          label="Website"
          value={
            profile.website ? (
              <a
                className={textLink}
                href={profile.website}
                rel="noreferrer"
                target="_blank"
              >
                {new URL(profile.website).hostname}
              </a>
            ) : null
          }
        />
      </dl>
      <AsOf
        observedAt={profile.observedAt}
        source="Company profile"
        sourceUrl={profile.sourceUrl}
        staleAfterMs={STALE_AFTER_MS.research}
        label="Observed"
      />
    </div>
  );
}

const TREND = {
  "above-50-day": "Close above its 50-day average",
  "below-50-day": "Close below its 50-day average",
  "at-50-day": "Close at its 50-day average",
  unavailable: "Not enough history",
} as const;

export function TechnicalsPanel({ research }: { research: ResearchView }) {
  const t = research.technicals;
  if (!t) return <EmptyState title="Technicals are unavailable." />;
  const usd = (value: typeof t.close | null) =>
    value
      ? formatSharePrice(value, research.profile?.currency)
      : "Not reported";
  const metrics = [
    ["Last close", usd(t.close)],
    ["50-day average", usd(t.sma50)],
    ["200-day average", usd(t.sma200)],
    ["RSI (14)", t.rsi14 ? formatUnitsText(t.rsi14, 1) : "Not reported"],
  ] as const;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {metrics.map(([label, value]) => (
          <StatTile key={label} label={label} value={value} />
        ))}
      </div>
      <Badge
        tone={t.trend === "unavailable" ? "neutral" : "accent"}
        className="w-fit"
      >
        <span className="sr-only">Trend: </span>
        {TREND[t.trend]}
      </Badge>
      <ResearchRange
        label="52-week range"
        low={t.low52w}
        high={t.high52w}
        current={t.close}
        currency={research.profile?.currency}
      />
      <AsOf
        observedAt={t.asOf}
        source="Yahoo Finance daily closes"
        sourceUrl={t.sourceUrl}
        staleAfterMs={STALE_AFTER_MS.research}
        label="Close of"
      />
    </div>
  );
}

function FinancialsValue({ item }: { item: Fundamental | null }) {
  if (!item)
    return (
      <span className="text-muted">
        <span aria-hidden="true">–</span>
        <span className="sr-only">Not reported</span>
      </span>
    );
  return (
    <a
      className={textLink}
      href={item.sourceUrl}
      rel="noreferrer"
      target="_blank"
    >
      {item.unit === "USD"
        ? formatCompactUsd(item.value)
        : `${formatUnitsText(item.value, 2)} ${item.unit}`}
    </a>
  );
}

export function FinancialsPanel({ research }: { research: ResearchView }) {
  const tables = financialsTables(research.fundamentals);
  if (!tables.length)
    return <EmptyState title="No reported financials were found." />;
  return (
    <div className="flex flex-col gap-5">
      {tables.map(({ period, periodEnds, rows }) => (
        <Table key={period}>
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="px-2 py-2">
                {period === "annual" ? "Annual" : "Quarterly"}
              </TableHead>
              {periodEnds.map((end) => (
                <TableHead
                  key={end}
                  scope="col"
                  className="px-2 py-2 text-right"
                >
                  {formatDay(end) ?? end}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableHead scope="row" className="px-2 py-2.5 text-ink">
                  {row.label}
                </TableHead>
                {row.cells.map((item, index) => (
                  <TableCell
                    key={periodEnds[index]}
                    className="px-2 py-2.5 text-right whitespace-nowrap"
                  >
                    <FinancialsValue item={item} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
    </div>
  );
}

export function EventsPanel({ research }: { research: ResearchView }) {
  if (!research.events.length)
    return <EmptyState title="No dividends, splits or filings were found." />;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {research.events.map((event) => (
        <li key={event.id}>
          <a
            className={listRow}
            href={event.sourceUrl}
            rel="noreferrer"
            target="_blank"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-small font-medium text-ink">
                {event.title}
              </span>
              <span className="text-caption text-muted">{event.detail}</span>
            </span>
            <span className="shrink-0 text-caption tabular-nums text-muted">
              {formatDay(event.date) ?? event.date}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
