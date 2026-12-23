// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { idleWallet, type WalletState } from "./context";
import type * as WalletContext from "./context";

const state = vi.hoisted(() => ({
  wallet: null as WalletState | null,
}));

vi.mock("./context", async () => {
  const actual = await vi.importActual<typeof WalletContext>("./context");
  return { ...actual, useWallet: () => state.wallet };
});

const { ConnectButton } = await import("./ConnectButton");

const ADDRESS = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

function wallet(overrides: Partial<WalletState>): WalletState {
  return { ...idleWallet, status: "disconnected", ...overrides };
}

afterEach(() => {
  cleanup();
  state.wallet = null;
});

describe("ConnectButton", () => {
  it("opens the wallet picker from Connect wallet", async () => {
    const open = vi.fn();
    state.wallet = wallet({ open });
    render(<ConnectButton />);
    await userEvent.click(
      screen.getByRole("button", { name: "Connect wallet" }),
    );
    expect(open).toHaveBeenCalledOnce();
  });

  it("says Connecting while the wallet stack loads", () => {
    state.wallet = wallet({ status: "connecting" });
    render(<ConnectButton />);
    const button = screen.getByRole("button", { name: "Connecting…" });
    expect(button.getAttribute("aria-busy")).toBe("true");
  });

  it("opens a menu before disconnecting a connected wallet", async () => {
    const disconnect = vi.fn();
    state.wallet = wallet({
      status: "connected",
      signer: {
        address: ADDRESS,
        kind: "e2e",
        cluster: "mainnet",
        supportedTransactionVersions: [0],
        signTransactions: async (unsigned) => [...unsigned],
        signMessage: null,
      },
      disconnect,
    });
    render(<ConnectButton />);
    const trigger = screen.getByRole("button", {
      name: "9xQe…VFin · Wallet connected",
    });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    expect(disconnect).not.toHaveBeenCalled();
    expect(await screen.findByText(ADDRESS)).toBeTruthy();
    expect(
      screen.getByText("Ovelo never holds your keys or funds."),
    ).toBeTruthy();
    await userEvent.click(screen.getByRole("menuitem", { name: "Disconnect" }));
    await waitFor(() => expect(disconnect).toHaveBeenCalledOnce());
  });
});
