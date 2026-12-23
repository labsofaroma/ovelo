import { z } from "zod";
import { fixedSchema } from "../shared/fixed";

/** One observed USD close of the token, from Jupiter. */
export const tokenCandleSchema = z.object({
  t: z.number().int(),
  c: fixedSchema,
});
export type TokenCandle = z.infer<typeof tokenCandleSchema>;

const DAY_MS = 86_400_000;

/**
 * Jupiter chart windows the app offers. Each range names the provider interval and how many
 * bars cover that window, so a chart never asks for more history than the range shows.
 */
export const CHART_RANGES = {
  "1d": {
    label: "1D",
    interval: "15_MINUTE",
    minutes: 15,
    candles: 96,
    windowMs: DAY_MS,
    closes: "15-minute closes",
  },
  "1w": {
    label: "1W",
    interval: "1_HOUR",
    minutes: 60,
    candles: 168,
    windowMs: 7 * DAY_MS,
    closes: "hourly closes",
  },
  "1m": {
    label: "1M",
    interval: "4_HOUR",
    minutes: 240,
    candles: 186,
    windowMs: 31 * DAY_MS,
    closes: "4-hour closes",
  },
  "3m": {
    label: "3M",
    interval: "1_DAY",
    minutes: 1_440,
    candles: 92,
    windowMs: 93 * DAY_MS,
    closes: "daily closes",
  },
  "1y": {
    label: "1Y",
    interval: "1_DAY",
    minutes: 1_440,
    candles: 366,
    windowMs: 366 * DAY_MS,
    closes: "daily closes",
  },
} as const;

export type ChartRangeId = keyof typeof CHART_RANGES;
export const CHART_RANGE_IDS = Object.keys(CHART_RANGES) as ChartRangeId[];

export const chartRangeSchema = z.enum(["1d", "1w", "1m", "3m", "1y"]);
export const chartMintSchema = z
  .string()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "must be a base58 mint");

/** Two closes are the fewest that can draw a line. */
export const MIN_CHART_CLOSES = 2;
