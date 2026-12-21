import Link from "next/link";
import { AssetAvatar, Change } from "@ovelo/ui";
import { NextAvatarImage } from "../../shared/components/NextAvatarImage";
import { StaleBadge } from "../../shared/components/StaleBadge";
import { changeProp, formatCompactUsd } from "../../shared/fixed";
import {
  STALE_AFTER_MS,
  classifyFreshness,
  formatObservedAt,
} from "../../shared/freshness";
import { routes } from "../../shared/routes";
import { PRICE_SOURCE_LABEL } from "../labels";
import type { MarketsView } from "../schema";
import { getMarkets } from "../server";
import { tickerRows, type TickerRow } from "../ticker";
import { TickerTrack } from "./TickerTrack";

const SECONDS_PER_ITEM = 7;

/** The running price line under the top bar, on every app page. Nothing to show → no line. */
export async function MarketTicker() {
  const markets = await getMarkets();
  return markets.state === "ok" ? (
    <MarketTickerView view={markets.data} />
  ) : null;
}

export function MarketTickerView({ view }: { view: MarketsView }) {
  const rows = tickerRows(view.rows);
  if (!rows.length) return null;
  const sources = [
    ...new Set(
      rows.flatMap((row) =>
        row.priceSource ? [PRICE_SOURCE_LABEL[row.priceSource]] : [],
      ),
    ),
  ].join(", ");
  const note = `Market cap and 24h change of the Solana token${
    sources ? ` · ${sources}` : ""
  } · As of ${formatObservedAt(view.asOf)}`;

  return (
    <section
      data-ui="v2"
      aria-label="Token prices, last 24 hours"
      className="flex h-13 items-center border-b border-line bg-bg"
    >
      <div className="shrink-0 pl-3 empty:hidden">
        <StaleBadge
          observedAt={view.asOf}
          staleAfterMs={STALE_AFTER_MS.snapshot}
          initial={classifyFreshness(view.asOf, STALE_AFTER_MS.snapshot)}
        />
      </div>
      <TickerTrack
        seconds={rows.length * SECONDS_PER_ITEM}
        copy={<TickerItems rows={rows} note={note} copy />}
      >
        <TickerItems rows={rows} note={note} />
      </TickerTrack>
    </section>
  );
}

function TickerItems({
  rows,
  note,
  copy = false,
}: {
  rows: readonly TickerRow[];
  note: string;
  copy?: boolean;
}) {
  return (
    <ul className="flex items-center">
      {rows.map((row) => (
        <li key={row.mint}>
          <Link
            href={routes.stock(row.symbol)}
            prefetch={false}
            tabIndex={copy ? -1 : undefined}
            className="flex h-12 items-center gap-2 rounded-control px-4 text-caption whitespace-nowrap tabular-nums hover:bg-raised focus-ring"
          >
            <AssetAvatar
              asset={{
                symbol: row.symbol,
                mint: row.mint,
                issuer: row.issuer,
                underlyingSymbol: row.underlyingSymbol,
                logoUrl: row.logoUrl,
              }}
              size="sm"
              ImageComponent={NextAvatarImage}
            />
            <span>
              <strong className="font-semibold text-ink">{row.symbol}</strong>
              <span className="text-muted"> /USDC</span>
            </span>
            <span className="text-muted">
              <abbr title="Market cap" className="no-underline">
                MC
              </abbr>{" "}
              <span className="text-ink">
                {formatCompactUsd(row.marketCap)}
              </span>
            </span>
            <Change percent={changeProp(row.change24h)} />
          </Link>
        </li>
      ))}
      <li className="px-4 text-caption whitespace-nowrap text-muted">{note}</li>
    </ul>
  );
}
