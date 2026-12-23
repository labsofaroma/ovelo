/**
 * Published platform fee. 1% is 100 bps. Collection is off: quotes still encode 0.
 */
export const PLATFORM_FEE_BPS = 100;
export const PLATFORM_FEE_PERCENT = "1%";

export const platformFeeCopy = {
  published: "The platform fee is 1%.",
  collectionOff: "Ovelo is not collecting it now.",
  publishedAndOff: "The platform fee is 1%. Ovelo is not collecting it now.",
  review: "1% · collection off",
} as const;
