import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Callout, Section, cn } from "@ovelo/ui";
import { LivePriceDetail } from "@/features/live/components/LiveObserved";
import { v1Metadata } from "@/features/shared/metadata";
import { routes } from "@/features/shared/routes";
import { linkButtonSmall, pageContainer } from "@/features/shared/styles";
import {
  PriceHistory,
  ResearchSections,
} from "@/features/stock/components/ResearchSections";
import { StickyBuyBar } from "@/features/stock/components/StickyBuyBar";
import { StockFacts } from "@/features/stock/components/StockFacts";
import { StockHeader } from "@/features/stock/components/StockHeader";
import { TokenChart } from "@/features/stock/components/TokenChart";
import { TradeUnavailable } from "@/features/stock/components/TradePlaceholder";
import { TradeIsland } from "@/features/trade/components/TradeIsland";
import { getStockPage } from "@/features/stock/server";

type Props = { params: Promise<{ symbol: string }> };

/**
 * M4: v1 HTML renders per request (the CSP nonce is per request, see RootDocument); the market
 * snapshot and research still come from the Next data cache.
 */

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { symbol } = await params;
  const page = await getStockPage(symbol);
  if (page.state !== "ok")
    return { title: "Stock", robots: { index: false, follow: false } };
  const { row } = page.lookup;
  return v1Metadata({
    title: `${row.symbol} · ${row.name}`,
    description: `${row.name} (${row.symbol}) tokenized stock on Solana: observed token price, company research and news, each with its source and time.`,
    path: routes.stock(row.symbol),
  });
}

export default async function StockPage({ params }: Props) {
  const { symbol } = await params;
  const page = await getStockPage(symbol);
  if (page.state === "not-found") notFound();
  const current =
    page.state === "ok"
      ? page.lookup.row.symbol
      : decodeURIComponentSafe(symbol);

  return (
    <main
      id="main-content"
      className={cn(
        pageContainer,
        "flex flex-col gap-3 pb-24 md:px-8 lg:pb-12",
      )}
    >
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-caption"
      >
        <Link
          className={`${linkButtonSmall.ghost} -ml-2`}
          href={routes.markets}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Markets
        </Link>
        <span aria-hidden="true" className="text-muted">
          /
        </span>
        <span aria-current="page" className="text-muted">
          {current}
        </span>
      </nav>

      {page.state === "unavailable" ? (
        <Section variant="hero" headingLevel="h1" title={current}>
          <Callout tone="danger" title="Market data is unavailable right now">
            The issuer catalog could not be loaded, so this listing and its
            price cannot be shown. {page.error.message} Try again in a few
            minutes.
          </Callout>
        </Section>
      ) : (
        <StockBody page={page} />
      )}
    </main>
  );
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value).slice(0, 24);
  } catch {
    return "Stock";
  }
}

function StockBody({
  page,
}: {
  page: Extract<Awaited<ReturnType<typeof getStockPage>>, { state: "ok" }>;
}) {
  const { row } = page.lookup;
  const research = page.research;
  // With no pool there is no token chart: the share's own history takes the main slot instead.
  const history =
    page.hasPool === false &&
    research.state === "ok" &&
    research.data.closes.length
      ? research.data
      : null;
  const tradable = !row.tradingHalted && row.verified;
  return (
    // Source order is the phone order: chart, ticket, research. On wide screens the ticket and the
    // token facts are a right-hand column that stays in view while the left one scrolls.
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_23rem] xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 flex-col gap-4">
        <StockHeader row={row} />
        {page.hasPool !== false ? (
          <TokenChart mint={row.mint} symbol={row.symbol} />
        ) : history ? (
          <PriceHistory
            data={history}
            underlyingSymbol={row.underlyingSymbol}
            note={`This is the ${row.underlyingSymbol} share price, not the ${row.symbol} token price. DexScreener lists no Solana pool for ${row.symbol}, so there is no token chart.`}
          />
        ) : (
          <Section title="No price chart yet">
            <p className="text-body text-muted">
              DexScreener lists no Solana pool for {row.symbol}, and no share
              price history was observed.
            </p>
          </Section>
        )}
      </div>
      <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        {/* Below the 4rem app bar; a tall order review scrolls inside the column. */}
        <div className="flex flex-col gap-4 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto xl:rounded-panel xl:[scrollbar-width:thin]">
          {tradable ? (
            <TradeIsland
              layout="panel"
              title={`Buy ${row.symbol}`}
              target={{
                kind: "spot",
                mint: row.mint,
                legs: [
                  {
                    mint: row.mint,
                    symbol: row.symbol,
                    name: row.name,
                    weightBps: 10_000,
                  },
                ],
              }}
            />
          ) : (
            <TradeUnavailable
              name={row.symbol}
              reason={
                row.tradingHalted
                  ? "The issuer has paused trading for this asset."
                  : "This listing is not verified by its issuer, so it cannot be bought here."
              }
            />
          )}
          <StockFacts
            row={row}
            research={research.state === "ok" ? research.data : null}
          />
        </div>
      </div>
      <div className="min-w-0 xl:col-start-1">
        <ResearchSections
          research={research}
          underlyingSymbol={row.underlyingSymbol}
          showHistory={!history}
        />
      </div>
      {tradable ? (
        <StickyBuyBar
          label={`Buy ${row.symbol}`}
          detail={<LivePriceDetail row={row} />}
        />
      ) : null}
    </div>
  );
}
