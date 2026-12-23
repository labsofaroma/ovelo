"use client";

import { useEffect, useRef } from "react";
import { usePortfolio } from "../portfolio/queries";
import { USDC_MINT, USDT_MINT } from "../trade/schema";
import { newAccountsLamports } from "../wallet/onboarding";
import { canPay } from "./funds";
import { stepViewed, walletConnected, type OnboardingStep } from "./funnel";

function holdingRaw(
  holdings: readonly { mint: string; raw: string }[],
  mint: string,
): bigint {
  return BigInt(holdings.find((h) => h.mint === mint)?.raw ?? "0");
}

/** Real balances for the funds step: SOL, USDC and USDT from the wallet's mainnet holdings. */
export function useOnboarding(address: string | null, tokens: number) {
  const portfolio = usePortfolio(address);
  const data = portfolio.data?.portfolio;
  const sol = data ? BigInt(data.sol.raw) : null;
  const usdc = data ? holdingRaw(data.holdings, USDC_MINT) : null;
  const usdt = data ? holdingRaw(data.holdings, USDT_MINT) : null;
  const needed = newAccountsLamports(tokens);
  const funded =
    sol !== null &&
    usdc !== null &&
    usdt !== null &&
    canPay({ sol, usdc, usdt, needed });
  const step: OnboardingStep = !address
    ? "wallet"
    : sol === null || sol < needed || !funded
      ? "funds"
      : "first_buy";
  const seen = useRef(new Set<OnboardingStep>());
  useEffect(() => {
    if (seen.current.has(step)) return;
    seen.current.add(step);
    stepViewed(step);
  }, [step]);
  const connectedOnce = useRef(false);
  useEffect(() => {
    if (address && !connectedOnce.current) {
      connectedOnce.current = true;
      walletConnected();
    }
  }, [address]);
  return {
    step,
    loading: Boolean(address) && portfolio.isPending,
    error: portfolio.isError,
    sol,
    usdc,
    usdt,
    needed,
  };
}
