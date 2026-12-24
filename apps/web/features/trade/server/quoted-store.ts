import "server-only";
import type { Redis } from "@upstash/redis";

/**
 * Quote-time settlement snapshot. Solflare signs its simulation service's enriched
 * transaction, so submit may receive bytes that are not the reviewed message. The
 * snapshot lets that rewrite be accepted only when the reviewed outputs and debit still hold.
 */

export type QuotedLeg = {
  mint: string;
  minimumAmount: string;
  tx: number;
  destination: string;
};

export type QuotedTrade = {
  requestId: string;
  taker: string;
  inputMint: string;
  inputAccount: string | null;
  inAmount: string;
  walletDebit: string;
  legs: QuotedLeg[];
  expiresAt: number;
  /** Unsigned reviewed transactions. Refresh replaces only their blockhash before signing. */
  transactions?: string[];
};

export interface QuotedTradeStore {
  save(quote: QuotedTrade): Promise<void>;
  get(requestId: string): Promise<QuotedTrade | null>;
}

const TTL_SECONDS = 180;
const key = (id: string) => `v1:quote:${id}`;

export function redisQuotedTradeStore(redis: Redis): QuotedTradeStore {
  return {
    async save(quote) {
      await redis.set(key(quote.requestId), JSON.stringify(quote), {
        ex: TTL_SECONDS,
      });
    },
    async get(requestId) {
      const value = await redis.get(key(requestId));
      return typeof value === "string"
        ? (JSON.parse(value) as QuotedTrade)
        : null;
    },
  };
}

export function memoryQuotedTradeStore(): QuotedTradeStore {
  const quotes = new Map<string, QuotedTrade>();
  return {
    async save(quote) {
      quotes.set(quote.requestId, quote);
    },
    async get(requestId) {
      return quotes.get(requestId) ?? null;
    },
  };
}
