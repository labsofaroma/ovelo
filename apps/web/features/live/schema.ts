import { z } from "zod";
import { marketRowSchema, pulseSchema } from "../markets/schema";

/** Most mints one page may follow: a full markets page (PAGE_SIZE) or a basket, with room. */
export const MAX_LIVE_MINTS = 60;

/** The market figures of a row that move between catalog snapshots. */
export const livePatchSchema = marketRowSchema.pick({
  mint: true,
  price: true,
  priceObservedAt: true,
  priceSource: true,
  change24h: true,
  volume24h: true,
  liquidity: true,
  marketCap: true,
  reference: true,
});
export type LivePatch = z.infer<typeof livePatchSchema>;

/** One event of GET /api/v1/markets/live. Only what changed since the previous event is sent. */
export const liveMessageSchema = z.object({
  /** When Jupiter last answered; null until the first answer of this process. */
  at: z.string().nullable(),
  patches: z.array(livePatchSchema),
  /** Null when unchanged, or when the page did not ask for it. */
  pulse: pulseSchema.nullable(),
  /** Catalog rows of the pulse's movers, each sent once per connection. */
  listings: z.array(marketRowSchema),
});
export type LiveMessage = z.infer<typeof liveMessageSchema>;

const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const liveQuerySchema = z
  .object({
    mints: z
      .string()
      .default("")
      .transform((value) => [...new Set(value.split(",").filter(Boolean))])
      .pipe(z.array(z.string().regex(MINT)).max(MAX_LIVE_MINTS)),
    pulse: z
      .enum(["0", "1"])
      .default("0")
      .transform((value) => value === "1"),
  })
  .refine((query) => query.pulse || query.mints.length > 0, {
    message: "nothing to follow",
  });
export type LiveQuery = z.infer<typeof liveQuerySchema>;
