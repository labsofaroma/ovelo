import "server-only";
import { after } from "next/server";
import { findRow } from "@/features/markets/filter";
import {
  getMarkets,
  issuerCatalogView,
  lastMarketsView,
} from "@/features/markets/server";
import type { MarketsView } from "@/features/markets/schema";
import { AppError, mapError } from "@/server/errors";
import { tradeEvent } from "@/server/telemetry";
import type { QuoteRequestBody, SubmitRequestBody } from "../schema";
import { creatorDb, quoteDeps, refreshDeps, submitDeps } from "./deps";
import { prepareQuote, type PreparedQuote } from "./quote";
import { refreshQuoteLifetime } from "./refresh";
import type { TradeRecord } from "./store";
import { getTrade, submitTrade } from "./submit";
import { resolveTarget } from "./target";
import { creatorBasketId, loadCreatorTarget } from "./creator-target";

/**
 * Services behind the thin /api/v1/trade handlers: parse(schema) → service → typed result →
 * mapError (§5.4). Each stage leaves a structured, redacted log line and a Sentry breadcrumb.
 */

/**
 * A catalog refresh can take most of a minute, and Next holds the quote route open until it
 * finishes. The stock page already loaded a snapshot; quote against that and refresh afterwards.
 */
export async function catalogForQuote(
  body: QuoteRequestBody,
): Promise<MarketsView> {
  const last = lastMarketsView();
  const spotReady =
    body.target.kind !== "spot" ||
    Boolean(last && findRow(last.view.rows, body.target.mint));
  if (last && spotReady) {
    after(() => {
      void getMarkets();
    });
    return last.view;
  }
  // The priced snapshot can take most of a minute after a cold start. Issuer catalogs already
  // name every listing a quote may trade, so the route does not wait on Jupiter prices.
  try {
    const issuer = await issuerCatalogView();
    const issuerReady =
      body.target.kind !== "spot" ||
      Boolean(findRow(issuer.rows, body.target.mint));
    if (issuerReady) {
      after(() => {
        void getMarkets();
      });
      return issuer;
    }
  } catch {
    // The priced snapshot below is the remaining source of the listing.
  }
  const markets = await getMarkets();
  if (markets.state !== "ok")
    throw new AppError("UPSTREAM_UNAVAILABLE", {
      detail: "issuer catalog unavailable for trade",
    });
  return markets.data;
}

export async function quoteTrade(
  body: QuoteRequestBody,
): Promise<PreparedQuote> {
  const markets = await catalogForQuote(body);
  const creatorId =
    body.target.kind === "basket"
      ? creatorBasketId(body.target.basketId)
      : null;
  const creator = creatorId
    ? await loadCreatorTarget(creatorDb(), creatorId)
    : null;
  const target = resolveTarget(body, markets, creator);
  tradeEvent("quote.requested", {
    kind: target.kind,
    legs: target.legs.length,
    taker: body.taker,
  });
  try {
    const prepared = await prepareQuote({ ...body, target }, quoteDeps());
    tradeEvent("quote.prepared", {
      requestId: prepared.requestId,
      mode: prepared.mode,
      transactions: prepared.transactions.length,
      version: prepared.transactionVersion,
      unitsConsumed: prepared.quote.unitsConsumed,
    });
    return prepared;
  } catch (error) {
    tradeEvent("quote.refused", { code: mapError(error).body.code }, "warning");
    throw error;
  }
}

export async function refreshSignedQuote(authorization: unknown) {
  return refreshQuoteLifetime(authorization, refreshDeps());
}

export async function submitSignedTrade(
  body: SubmitRequestBody,
): Promise<TradeRecord> {
  try {
    const record = await submitTrade(body, submitDeps());
    tradeEvent(
      "submit.result",
      {
        requestId: record.id,
        status: record.status,
        mode: record.mode,
        signatures: record.signatures,
      },
      record.status === "failed" ? "warning" : "info",
    );
    return record;
  } catch (error) {
    tradeEvent(
      "submit.refused",
      { code: mapError(error).body.code },
      "warning",
    );
    throw error;
  }
}

export async function tradeStatus(id: string): Promise<TradeRecord> {
  const record = await getTrade(id, submitDeps());
  if (!record) throw new AppError("NOT_FOUND", { detail: "unknown trade id" });
  return record;
}

/** What a client may see of a trade record (no receipt internals). */
export function publicRecord(record: TradeRecord) {
  return {
    id: record.id,
    status: record.status,
    mode: record.mode,
    signatures: record.signatures,
    bundleId: record.bundleId,
    submittedAt: record.submittedAt,
    updatedAt: record.updatedAt,
    slot: record.slot,
    error: record.error,
  };
}
