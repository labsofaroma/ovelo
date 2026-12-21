import { z } from "zod";

/** Longest useful query: a base58 mint is at most 44 characters. */
export const MAX_QUERY = 64;
export const RESULT_LIMIT = 8;

/** The `q` parameter is untrusted: trimmed and cut, never rejected. */
export const searchQuerySchema = z
  .string()
  .transform((value) => value.trim().slice(0, MAX_QUERY));

export const searchHitSchema = z.object({
  mint: z.string().min(1),
  symbol: z.string().min(1),
  name: z.string(),
  underlyingSymbol: z.string(),
  issuer: z.enum(["xstocks", "prestocks", "backpack", "other"]),
  logoUrl: z.string().nullable(),
  /** The listing's page: by symbol, or by mint when another listing owns the symbol. */
  href: z.string().regex(/^\/stock\//),
  /** Why it cannot be bought here (halted, unverified), or null. */
  notice: z.string().nullable(),
});
export type SearchHit = z.infer<typeof searchHitSchema>;

export const searchResponseSchema = z.object({
  /** `popular`: no query, so the highest observed 24h token volume. */
  kind: z.enum(["matches", "popular"]),
  total: z.number().int(),
  hits: z.array(searchHitSchema),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;
