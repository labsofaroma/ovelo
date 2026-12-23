// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { canPay } from "../funds";
import { onboardingCopy } from "../copy";

const { OnboardingSteps } = await import("./OnboardingSteps");
afterEach(cleanup);

const WALLET = "7e5pxK83ceXb2iWXBizF1U8MdL7C5VcVBBXpDWaYo3x1";
const base = {
  suggestion: { id: "sol-core", name: "Solana Core", tokens: 3 },
  capText: "$50",
  paused: false,
  beta: false,
  pageUrl: "https://ovelo.example/get-started",
};
const funds = (over = {}) => ({
  step: "funds" as const,
  loading: false,
  error: false,
  sol: 10_000_000n,
  usdc: 25_000_000n,
  usdt: 0n,
  needed: 6_000_000n,
  ...over,
});

describe("canPay", () => {
  it("accepts USDC, USDT, or SOL left after token-account rent", () => {
    expect(
      canPay({ sol: 6_000_000n, usdc: 1n, usdt: 0n, needed: 6_000_000n }),
    ).toBe(true);
    expect(
      canPay({ sol: 6_000_000n, usdc: 0n, usdt: 1n, needed: 6_000_000n }),
    ).toBe(true);
    expect(
      canPay({ sol: 6_000_001n, usdc: 0n, usdt: 0n, needed: 6_000_000n }),
    ).toBe(true);
    expect(
      canPay({ sol: 6_000_000n, usdc: 0n, usdt: 0n, needed: 6_000_000n }),
    ).toBe(false);
  });
});

describe("OnboardingSteps", () => {
  it("no wallet: Reown connect copy, install links, and phone links that open this page in the wallet's browser", () => {
    render(
      <OnboardingSteps
        address={null}
        funds={funds({ step: "wallet", sol: null, usdc: null, usdt: null })}
        {...base}
      />,
    );
    expect(screen.getByText(onboardingCopy.noWallet)).toBeTruthy();
    expect(onboardingCopy.noWallet).toMatch(/Reown AppKit/);
    expect(onboardingCopy.noWallet).toMatch(/WalletConnect QR code/);
    expect(onboardingCopy.noWallet).toMatch(/Search Wallet/);
    expect(screen.getByText(onboardingCopy.needWallet)).toBeTruthy();
    expect(screen.getByText(onboardingCopy.phone)).toBeTruthy();
    expect(
      screen.queryByText(/Wallets already in this browser appear there/),
    ).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Install Phantom" })
        .getAttribute("href"),
    ).toBe("https://phantom.com/download");
    expect(
      screen
        .getByRole("link", { name: "Open in Phantom" })
        .getAttribute("href"),
    ).toBe(
      "https://phantom.app/ul/browse/https%3A%2F%2Fovelo.example%2Fget-started?ref=https%3A%2F%2Fovelo.example",
    );
    expect(screen.getByRole("link", { name: "Open in Solflare" })).toBeTruthy();
    expect(
      screen.queryByText(
        "Use Connect wallet in the top bar once a wallet is installed.",
      ),
    ).toBeNull();
  });

  it("real balances, the SOL needed for the suggested basket, and whether it is enough", () => {
    render(<OnboardingSteps address={WALLET} funds={funds()} {...base} />);
    expect(
      screen.getByText(onboardingCopy.balances("0.0100", "25.00", "0.00")),
    ).toBeTruthy();
    expect(screen.getByText(/has 3 tokens/)).toBeTruthy();
    expect(screen.getByText(onboardingCopy.solOk)).toBeTruthy();
    expect(screen.getByText(onboardingCopy.payWith)).toBeTruthy();
    expect(screen.queryByText(onboardingCopy.noPayment)).toBeNull();
  });

  it("short of SOL and no payment token: says how much SOL is missing; links to no exchange", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds({ sol: 1_000_000n, usdc: 0n, usdt: 0n })}
        {...base}
      />,
    );
    expect(screen.getByText(onboardingCopy.solShort("0.0050"))).toBeTruthy();
    expect(screen.getByText(onboardingCopy.noPayment)).toBeTruthy();
    const hrefs = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href") ?? "");
    expect(
      hrefs.filter((h) => /moonpay|coinbase|ramp|transak|binance/i.test(h)),
    ).toEqual([]);
  });

  it("no USDC: leftover SOL still counts as a payment token", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds({ sol: 10_000_000n, usdc: 0n, usdt: 0n })}
        {...base}
      />,
    );
    expect(screen.queryByText(onboardingCopy.noPayment)).toBeNull();
    expect(screen.getByText(onboardingCopy.payWith)).toBeTruthy();
  });

  it("balances unavailable: says so, never a zero", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds({ error: true, sol: null, usdc: null, usdt: null })}
        {...base}
      />,
    );
    expect(screen.getByText(onboardingCopy.balancesUnavailable)).toBeTruthy();
  });

  it("the suggestion opens the basket's trade ticket, says why it is shown and that it is not advice", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds({ step: "first_buy" })}
        {...base}
      />,
    );
    expect(
      screen
        .getByRole("link", { name: onboardingCopy.open })
        .getAttribute("href"),
    ).toBe("/basket/sol-core");
    expect(screen.getByText(/not a recommendation/)).toBeTruthy();
    expect(screen.getByText(onboardingCopy.gates)).toBeTruthy();
    expect(screen.queryByText(onboardingCopy.gatesBeta)).toBeNull();
    expect(screen.queryByText(/%|return|perform/i)).toBeNull();
  });

  it("private beta: the ticket note includes the invite", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds({ step: "first_buy" })}
        {...base}
        beta
      />,
    );
    expect(screen.getByText(onboardingCopy.gatesBeta)).toBeTruthy();
    expect(screen.queryByText(onboardingCopy.gates)).toBeNull();
  });

  it("no basket available: points to Markets", () => {
    render(
      <OnboardingSteps
        address={WALLET}
        funds={funds()}
        {...base}
        suggestion={null}
      />,
    );
    expect(
      screen.getByText(onboardingCopy.suggestionNone, { exact: false }),
    ).toBeTruthy();
  });
});
