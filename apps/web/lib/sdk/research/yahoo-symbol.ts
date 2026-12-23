/**
 * Yahoo Finance symbols for issuer tickers. US listings keep the ticker, with share classes
 * written as BRK-B. Other venues use the suffix Yahoo publishes, and xStocks appends the venue
 * letter to several European tickers (BWYL on London is BWY.L). Hong Kong and Korea tickers are
 * zero-padded. An unknown venue leaves the ticker unchanged.
 */
const VENUES: Record<
  string,
  { suffix: string; mark?: string; pad?: number }
> = {
  XHKG: { suffix: ".HK", pad: 4 },
  XTKS: { suffix: ".T" },
  XKRX: { suffix: ".KS", pad: 6 },
  XLON: { suffix: ".L", mark: "L" },
  XETR: { suffix: ".DE", mark: "D" },
  XPAR: { suffix: ".PA", mark: "P" },
  XMAD: { suffix: ".MC", mark: "E" },
  XAMS: { suffix: ".AS", mark: "A" },
  XBRU: { suffix: ".BR", mark: "B" },
  XHEL: { suffix: ".HE", mark: "H" },
  MTAA: { suffix: ".MI", mark: "M" },
  XMIL: { suffix: ".MI", mark: "M" },
  XWBO: { suffix: ".VI", mark: "V" },
  XLIS: { suffix: ".LS", mark: "U" },
  XDUB: { suffix: ".IR", mark: "I" },
};

/** Drop an exchange prefix the issuer catalog stores on a few tickers (`XETR:SHLD`). */
export function issuerTicker(symbol: string, mic?: string | null): string {
  const upper = symbol.trim().toUpperCase();
  const prefix = mic?.trim().toUpperCase();
  if (prefix && upper.startsWith(`${prefix}:`))
    return upper.slice(prefix.length + 1);
  return upper;
}

/**
 * A dotted xStock ticker (`BT.Ax`, `NDA.FIx`) names a share class Yahoo writes with a hyphen.
 * Used only when the issuer's local code does not match a Yahoo listing.
 */
export function yahooFallbackSymbol(
  tokenSymbol: string,
  mic?: string | null,
): string | null {
  const venue = mic ? VENUES[mic] : undefined;
  if (!venue) return null;
  const upper = tokenSymbol.trim().toUpperCase();
  const base = upper.endsWith("X") ? upper.slice(0, -1) : upper;
  if (!/^[A-Z0-9]{1,8}\.[A-Z]{1,3}$/.test(base)) return null;
  return `${base.replace(".", "-")}${venue.suffix}`;
}

export function yahooProviderSymbol(
  symbol: string,
  mic?: string | null,
): string {
  const upper = issuerTicker(symbol, mic);
  const venue = mic ? VENUES[mic] : undefined;
  if (!venue)
    return /^[A-Z]{1,6}\.[AB]$/.test(upper) ? upper.replace(".", "-") : upper;
  let local = upper;
  if (
    venue.mark &&
    local.endsWith(venue.mark) &&
    local.length > venue.mark.length
  )
    local = local.slice(0, -venue.mark.length);
  if (venue.pad && /^[0-9]+$/.test(local))
    local = local.padStart(venue.pad, "0");
  return `${local}${venue.suffix}`;
}
