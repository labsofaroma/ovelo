import { Button, NetworkBadge, Section, cn } from "@ovelo/ui";
import { ShieldCheck } from "lucide-react";
import { useId, useState } from "react";
// --- M9 compliance gate (additive) ---
import { TradeComplianceGate } from "../../compliance/components/TradeComplianceGate";
import { useComplianceRefresh } from "../../compliance/queries";
// --- end M9 compliance gate ---
import { ConnectButton } from "../../wallet/ConnectButton";
import { useWallet } from "../../wallet/context";
import { FUNDING_TOKENS } from "../schema";
import { useTradeFlow, type TradeTarget } from "../useTradeFlow";
import { ReviewPanel } from "./ReviewPanel";
import {
  FinePrint,
  TicketSide,
  amountInputClass,
  selectClass,
} from "./TicketParts";
import { TradeStatus } from "./TradeStatus";
import { BrandLogos } from "../../shared/components/BrandLogo";

/**
 * Buy ticket for one stock or one basket (replaces M3's "Trade (coming soon)"): a MAINNET
 * spot purchase signed by the user's wallet. Funding: USDC, USDT or SOL.
 */
export function TradeTicket({
  target,
  title,
  layout = "wide",
}: {
  target: TradeTarget;
  title: string;
  /** `panel`: a narrow column beside a chart; a tighter header and body. */
  layout?: "wide" | "panel";
}) {
  const ids = { amount: useId(), funding: useId(), heading: useId() };
  const wallet = useWallet();
  const flow = useTradeFlow(target);
  const [amount, setAmount] = useState("");
  const [funding, setFunding] = useState<string>(FUNDING_TOKENS[0].mint);
  const { state } = flow;
  const editing = state.step === "idle" || state.step === "error";
  const symbol = FUNDING_TOKENS.find((t) => t.mint === funding)?.symbol ?? "";

  // M9 compliance gate (additive): a gate refusal re-reads the status so the ticket shows why.
  useComplianceRefresh(state.step === "error" ? state.error.code : null);

  const requestQuote = () =>
    void flow.quote({ amount: amount.trim(), inputMint: funding });

  const panel = layout === "panel";

  return (
    <Section
      id="trade"
      className={
        panel
          ? "[&>header]:flex-row [&>header]:flex-wrap [&>header]:items-start [&>header]:justify-between xl:[&>[data-slot=section-body]]:px-5 xl:[&>[data-slot=section-body]]:pt-4 xl:[&>[data-slot=section-body]]:pb-5 xl:[&>header]:px-5 xl:[&>header]:pt-5"
          : ""
      }
      eyebrow={panel ? undefined : "Trade"}
      title={title}
      description={
        panel ? (
          <NetworkBadge kind="mainnet-spot" />
        ) : (
          "Buy from your own wallet on Solana mainnet. You review and sign every transaction."
        )
      }
      actions={
        panel ? (
          <ConnectButton />
        ) : (
          <>
            <NetworkBadge kind="mainnet-spot" />
            <ConnectButton />
          </>
        )
      }
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <fieldset className="flex min-w-0 flex-col gap-4" disabled={!editing}>
          <legend className="sr-only">Order</legend>
          <TicketSide>
            <div className="grid gap-3 sm:grid-cols-[1fr_9rem] sm:items-end">
              <div className="flex min-w-0 flex-col gap-2">
                <label
                  htmlFor={ids.amount}
                  className="text-caption font-medium text-muted"
                >
                  Amount ({symbol})
                </label>
                <input
                  id={ids.amount}
                  data-ticket-amount=""
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={amountInputClass}
                  placeholder="0.00"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label
                  htmlFor={ids.funding}
                  className="text-caption font-medium text-muted"
                >
                  Pay with
                </label>
                <span className="relative flex">
                  <BrandLogos
                    text={symbol}
                    size={20}
                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
                  />
                  <select
                    id={ids.funding}
                    value={funding}
                    onChange={(e) => setFunding(e.target.value)}
                    className={cn(selectClass, "pl-11")}
                  >
                    {FUNDING_TOKENS.map((token) => (
                      <option key={token.mint} value={token.mint}>
                        {token.symbol}
                      </option>
                    ))}
                  </select>
                </span>
              </div>
            </div>
          </TicketSide>
        </fieldset>
        {editing ? (
          // M9 compliance gate (additive): location, then terms, before a mainnet quote.
          <TradeComplianceGate signer={wallet.signer}>
            <div className="flex flex-col gap-3">
              <Button
                variant="solid"
                size="lg"
                fullWidth
                onClick={requestQuote}
                disabled={!amount.trim() || wallet.status !== "connected"}
              >
                Get quote
              </Button>
              {wallet.status !== "connected" ? (
                <FinePrint>
                  Connect a mainnet wallet to get a signable quote.
                </FinePrint>
              ) : null}
            </div>
          </TradeComplianceGate>
        ) : null}
        {state.step === "quoting" ? (
          <p role="status" className="text-small text-muted">
            Finding a route and simulating it on mainnet…
          </p>
        ) : null}
        {state.step === "review" || state.step === "expired" ? (
          <ReviewPanel
            quote={state.quote}
            expired={state.step === "expired"}
            onConfirm={() => void flow.sign()}
            onRequote={requestQuote}
            onCancel={flow.cancel}
            busy={false}
          />
        ) : null}
        <TradeStatus state={state} onReset={flow.cancel} />
        {wallet.error ? (
          <p
            role="alert"
            className="rounded-tile bg-down-soft px-4 py-3 text-small text-down"
          >
            {wallet.error}
          </p>
        ) : null}
        <p className="inline-flex items-center gap-2 border-t border-line pt-4 text-caption text-muted">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
          You review and sign in your own wallet. Ovelo never holds your keys or
          funds.
        </p>
      </div>
    </Section>
  );
}
