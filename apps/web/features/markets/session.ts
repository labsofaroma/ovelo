/**
 * The regular session of the US stock market (NYSE and Nasdaq: 09:30 to 16:00 New York time,
 * 13:00 on early-close days), from the exchanges' published holiday calendar. Tokens trade around
 * the clock; the shares they reference do not, which is why a share price can stand still.
 */
const HOLIDAYS = new Set([
  "2026-12-25",
  "2027-01-01",
  "2027-01-18",
  "2027-02-15",
  "2027-03-26",
  "2027-05-31",
  "2027-06-18",
  "2027-07-05",
  "2027-09-06",
  "2027-11-25",
  "2027-12-24",
]);
const EARLY_CLOSES = new Set(["2026-12-24", "2027-11-26"]);
/** The calendar above ends here. Past it the session is unknown, never guessed. */
const KNOWN_UNTIL = "2027-12-31";

const OPEN = 9 * 60 + 30;
const CLOSE = 16 * 60;
const EARLY_CLOSE = 13 * 60;

const NEW_YORK = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export type UsSession = {
  /** New York wall clock, "14:05:09". */
  clock: string;
  /** Minutes since New York midnight. */
  minute: number;
  /** Null when the calendar does not cover the date. */
  open: boolean | null;
  /** Today's session in minutes since midnight; null on a day without one. */
  hours: { open: number; close: number } | null;
};

export function usSession(now: number): UsSession {
  const part = Object.fromEntries(
    NEW_YORK.formatToParts(now).map((p) => [p.type, p.value]),
  );
  const date = `${part.year}-${part.month}-${part.day}`;
  const minute = Number(part.hour) * 60 + Number(part.minute);
  const clock = `${part.hour}:${part.minute}:${part.second}`;
  if (date > KNOWN_UNTIL) return { clock, minute, open: null, hours: null };
  const closed =
    part.weekday === "Sat" || part.weekday === "Sun" || HOLIDAYS.has(date);
  const hours = closed
    ? null
    : { open: OPEN, close: EARLY_CLOSES.has(date) ? EARLY_CLOSE : CLOSE };
  return {
    clock,
    minute,
    open: hours !== null && minute >= hours.open && minute < hours.close,
    hours,
  };
}
