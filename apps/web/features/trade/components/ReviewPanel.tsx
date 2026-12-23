import { Button, Callout, NetworkBadge } from "@ovelo/ui";
import { formatUnits } from "@ovelo/ui/format";
import { Fragment, useEffect, useState } from "react";
import { quoteClock, type LiveQuote } from "../flow";
import { usd } from "../../caps/config";
// --- M9 compliance gate (additive) ---
import { RiskDisclosure } from "../../compliance/components/RiskDisclosure";
import type { DisclosureSurface } from "../../compliance/disclosures";
import { BrandLogos } from "../../shared/components/BrandLogo";
import { platformFeeCopy } from "../../shared/platform-fee";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Which disclosure a quote needs: stock, curated basket or creator basket (UUID id). */
function disclosureSurface(quote: LiveQuote): DisclosureSurface {
  if (quote.quote.kind === "spot") return "spot";
  return UUID.test(quote.quote.basketId ?? "") ? "creator-basket" : "basket";
}
// --- end M9 compliance gate ---

/**
 * The review screen (PRODUCT.md): what is bought, the source and route, price impact, fees,
 * minimum received and how old the quote is. Encoded figures come from the quote response; a
 * figure the quote does not carry is shown as "not reported", never estimated. The Ovelo fee
 * row shows the published 1% with collection off; the quote still encodes platformFeeBps 0.
 */
/** Exact (fractionDigits = decimals): a minimum received is never rounded up. */
const units = (raw: string, decimals: number) =>
  formatUnits(BigInt(raw), decimals, { fractionDigits: decimals }).text;
const sol = (lamports: string) => units(lamports, 9);

function Row({
  label,
  value,
  first = false,
  logo,
}: {
  label: string;
  value: string;
  /** Starts a leg: a divider above (dl > div > dt|dd stays valid, axe definition-list). */
  first?: boolean;
  /** Names the service or token whose logo goes before the value. */
  logo?: string;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-2.5 text-small${first ? " border-t border-border-strong" : " border-t border-line first:border-t-0"}`}
    >
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium tabular-nums text-ink [overflow-wrap:anywhere]">
        <BrandLogos text={logo} className="mr-1.5 align-[-0.2em]" />
        {value}
      </dd>
    </div>
  );
}

export function ReviewPanel({
  quote,
  expired,
  onConfirm,
  onRequote,
  onCancel,
  busy,
}: {
  quote: LiveQuote;
  expired: boolean;
  onConfirm: () => void;
  onRequote: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);
  const { ageSeconds, remainingSeconds } = quoteClock(quote, now);

  return (
    <section aria-labelledby="review-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          id="review-title"
          className="font-display text-title font-normal tracking-[-0.02em] text-ink"
        >
          Review mainnet spot purchase
        </h3>
        <NetworkBadge kind="mainnet-spot" />
      </div>
      <dl className="flex flex-col rounded-tile border border-line bg-raised px-4">
        <Row
          label="Source"
          logo={quote.quote.source}
          value={`${quote.quote.source} route, simulated on mainnet`}
        />
        <Row
          label="You pay (max)"
          logo={quote.quote.inputSymbol}
          value={`${units(quote.quote.maxDebit, quote.quote.inputDecimals)} ${quote.quote.inputSymbol || "funding token"}`}
        />
        {quote.quote.legs.map((leg) => (
          // M9 a11y fix: the leg's rows are direct children of the <dl> (no nested div).
          <Fragment key={leg.mint}>
            <Row
              first
              label={`${leg.symbol} expected`}
              value={units(leg.outAmount, leg.decimals)}
            />
            <Row
              label={`${leg.symbol} minimum received`}
              value={units(leg.minimumAmount, leg.decimals)}
            />
            <Row
              label="Route"
              value={
                leg.hops === null
                  ? "not reported"
                  : `${leg.hops} hop${leg.hops === 1 ? "" : "s"}`
              }
            />
            <Row
              label="Price impact"
              value={
                leg.priceImpactPct === null
                  ? "not reported"
                  : `${(Number(leg.priceImpactPct) * 100).toFixed(3)}%`
              }
            />
          </Fragment>
        ))}
        <Row
          label="Slippage limit"
          value={`${quote.quote.slippageBps / 100}%`}
        />
        <Row
          label="Network fee"
          value={`${sol(quote.quote.fees.baseFeeLamports)} SOL`}
        />
        <Row
          label="Priority fee"
          value={
            quote.quote.fees.priorityFeeLamports === null
              ? "not reported"
              : `${sol(quote.quote.fees.priorityFeeLamports)} SOL`
          }
        />
        {quote.quote.fees.tipLamports !== "0" ? (
          <Row
            label="Bundle tip (Jito)"
            value={`${sol(quote.quote.fees.tipLamports)} SOL`}
          />
        ) : null}
        <Row label="Ovelo fee" value={platformFeeCopy.review} />
        <Row
          label="Transactions to sign"
          value={String(quote.transactions.length)}
        />
        {/* Phase A caps (W3): the server's own figures for this wallet. */}
        {quote.limits ? (
          <Row
            label="Beta limits"
            value={`max ${usd(BigInt(quote.limits.perTradeRaw))} per trade, ${usd(BigInt(quote.limits.remainingTodayRaw))} left today (UTC, before this trade)`}
          />
        ) : null}
        <Row label="Quote age" value={`${ageSeconds}s`} />
        <Row
          label="Expires in"
          value={expired ? "expired" : `${remainingSeconds}s`}
        />
      </dl>
      {quote.quote.atomicityWarning ? (
        <Callout role="note" tone="warning">
          {quote.quote.atomicityWarning}
        </Callout>
      ) : null}
      {/* M9 compliance gate (additive): live confirm controls exist only inside the disclosure. */}
      <RiskDisclosure surface={disclosureSurface(quote)}>
        <ReviewActions
          expired={expired}
          busy={busy}
          onConfirm={onConfirm}
          onRequote={onRequote}
          onCancel={onCancel}
        />
      </RiskDisclosure>
    </section>
  );
}

function ReviewActions({
  expired,
  busy,
  onConfirm,
  onRequote,
  onCancel,
}: {
  expired: boolean;
  busy: boolean;
  onConfirm: () => void;
  onRequote: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {expired ? (
        <Button variant="solid" size="lg" fullWidth onClick={onRequote}>
          Quote expired: get a new quote
        </Button>
      ) : (
        <Button
          variant="solid"
          size="lg"
          fullWidth
          onClick={onConfirm}
          loading={busy}
        >
          Sign and buy on mainnet
        </Button>
      )}
      <Button variant="secondary" fullWidth onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
    </div>
  );
}
