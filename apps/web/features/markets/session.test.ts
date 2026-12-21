import { describe, expect, it } from "vitest";
import { usSession } from "./session";

const at = (iso: string) => usSession(Date.parse(iso));

describe("usSession", () => {
  it("is open from 09:30 to 16:00 New York time, in winter and summer", () => {
    expect(at("2026-12-22T14:29:59Z").open).toBe(false);
    expect(at("2026-12-22T14:30:00Z")).toMatchObject({
      open: true,
      clock: "09:30:00",
    });
    expect(at("2026-12-22T21:00:00Z").open).toBe(false);
    expect(at("2027-07-01T13:30:00Z").open).toBe(true);
  });

  it("knows weekends, holidays and early closes", () => {
    expect(at("2026-12-26T16:00:00Z").hours).toBeNull();
    expect(at("2026-12-25T16:00:00Z")).toMatchObject({
      open: false,
      hours: null,
    });
    expect(at("2026-12-24T17:59:00Z").open).toBe(true);
    expect(at("2026-12-24T18:00:00Z").open).toBe(false);
  });

  it("does not guess past its calendar", () => {
    expect(at("2028-01-04T16:00:00Z").open).toBeNull();
  });
});
