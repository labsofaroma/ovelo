import "server-only";
import { receiptsReader } from "../trade/server/deps";
import { mainnetRpc } from "../trade/server/rpc";
import { logger } from "@/server/logger";
import { portfolioMarkets } from "./markets-view";
import { loadPnl } from "./pnl/service";
import type { PnlView } from "./pnl/schema";
import type { ActivityItem, PortfolioView } from "./schema";
import { getPortfolio, toActivity } from "./server";

/**
 * GET /api/v1/portfolio/:wallet: holdings (chain) + activity (our receipts), never mixed up, and
 * (M11) P&L from those receipts' exact fills. `pnl` is null when receipts are unavailable.
 */
export async function loadPortfolio(wallet: string): Promise<{
  portfolio: PortfolioView;
  activity: ActivityItem[] | null;
  pnl: PnlView | null;
}> {
  let markets: Awaited<ReturnType<typeof portfolioMarkets>> | undefined;
  const marketsView = async () => {
    markets ??= await portfolioMarkets();
    return markets;
  };
  // Start the price snapshot with the chain reads. The catalog refresh must not hold the
  // balances response: portfolioMarkets answers from memory or returns unpriced.
  const pricing = marketsView();
  const portfolio = await getPortfolio(wallet, {
    rpc: mainnetRpc,
    markets: () => pricing,
  });
  let activity: ActivityItem[] | null = null;
  let pnl: PnlView | null = null;
  try {
    const rows = await receiptsReader().listByWallet(wallet, 50);
    activity = toActivity(rows);
    pnl = await loadPnl(
      wallet,
      portfolio.holdings,
      rows,
      await marketsView().catch(() => null),
    ).catch((err: unknown) => {
      logger.warn({ err }, "pnl unavailable");
      return null;
    });
  } catch (err) {
    // Receipts storage down: say so (null), never show an empty history as if there were none.
    logger.warn({ err }, "activity unavailable");
  }
  return { portfolio, activity, pnl };
}
