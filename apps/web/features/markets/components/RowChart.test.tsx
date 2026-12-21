// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RowChart } from "./RowChart";

const MINT = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
const frame = () => document.querySelector("iframe");
let scroll: (isIntersecting: boolean) => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
        scroll = (isIntersecting) => act(() => notify([{ isIntersecting }]));
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("RowChart", () => {
  it("frames DexScreener only while the row is on screen", () => {
    render(<RowChart mint={MINT} symbol="AAPLx" />);
    expect(frame()).toBeNull();
    scroll(true);
    wait(300);
    expect(frame()!.src).toContain(
      `https://dexscreener.com/solana/${MINT}?embed=1`,
    );
    expect(frame()!.getAttribute("sandbox")).not.toContain("top-navigation");
    scroll(false);
    expect(frame()).toBeNull();
  });

  it("requests nothing for a row that is scrolled past", () => {
    render(<RowChart mint={MINT} symbol="AAPLx" />);
    scroll(true);
    wait(100);
    scroll(false);
    wait(1000);
    expect(frame()).toBeNull();
  });
});
