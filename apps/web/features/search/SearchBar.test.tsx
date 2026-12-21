// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchHit } from "./schema";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const client = vi.hoisted(() => ({ fetchSearch: vi.fn() }));
vi.mock("./client", () => client);
const { SearchBar } = await import("./SearchBar");

const hit = (symbol: string): SearchHit => ({
  mint: `mint-${symbol}`,
  symbol,
  name: `${symbol} Inc`,
  underlyingSymbol: symbol,
  issuer: "xstocks",
  logoUrl: null,
  href: `/stock/${symbol}`,
  notice: null,
});

beforeEach(() => {
  client.fetchSearch.mockImplementation(async (q: string) => {
    if (!q) return { kind: "popular", total: 1, hits: [hit("TOP")] };
    if (q === "none") return { kind: "matches", total: 0, hits: [] };
    return { kind: "matches", total: 2, hits: [hit("ONE"), hit("TWO")] };
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SearchBar", () => {
  it("⌘K focuses the field and shows the most traded listings", async () => {
    render(<SearchBar />);
    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
    await screen.findByRole("option", { name: /TOP/ });
    expect(screen.getByText("Highest 24h volume")).toBeTruthy();
  });

  it("arrow keys choose a result and Enter opens it", async () => {
    render(<SearchBar />);
    const input = screen.getByRole("combobox");
    await userEvent.type(input, "o");
    await screen.findByRole("option", { name: /TWO/ });
    await userEvent.keyboard("{ArrowDown}");
    const options = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(options[1]!.getAttribute("aria-selected")).toBe("true");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[1]!.id);
    await userEvent.keyboard("{Enter}");
    expect(push).toHaveBeenCalledExactlyOnceWith("/stock/TWO");
  });

  it("an Enter faster than the results opens the typed query, never the older list", async () => {
    render(<SearchBar />);
    await userEvent.click(screen.getByRole("combobox"));
    await screen.findByRole("option", { name: /TOP/ });
    await userEvent.keyboard("one{Enter}");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/stock/ONE"));
    expect(push).toHaveBeenCalledOnce();
  });

  it("says what is searchable when nothing matches", async () => {
    render(<SearchBar />);
    await userEvent.type(screen.getByRole("combobox"), "none");
    expect(await screen.findByText(/No listing matches “none”/)).toBeTruthy();
    expect(screen.getByText(/Other Solana tokens are not listed/)).toBeTruthy();
    await userEvent.keyboard("{Enter}");
    expect(push).not.toHaveBeenCalled();
  });

  it("shows a failure as a failure", async () => {
    client.fetchSearch.mockRejectedValue(new Error("down"));
    render(<SearchBar />);
    await userEvent.type(screen.getByRole("combobox"), "a");
    expect(await screen.findByText(/unavailable right now/)).toBeTruthy();
  });
});
