import { routes } from "../shared/routes";

export type TourStep = {
  id: string;
  /** The page the step is about. */
  path: string;
  /** `data-tour` name or id of the element to light up; null shows the card alone. */
  target: string | null;
  title: string;
  body: string;
};

/**
 * The guided tour, in order: every product page, one idea each. `stockPath` is a real listing
 * found when the tour starts; without one (market data unavailable) the stock steps are left out.
 * Wording follows PRODUCT.md: no figures, no promises, mainnet and paper always told apart.
 */
export function tourSteps(stockPath: string | null): TourStep[] {
  return [
    {
      id: "welcome",
      path: routes.markets,
      target: null,
      title: "Welcome to Ovelo",
      body: "Research tokenized stocks and buy them from your own Solana wallet. This tour walks through every page. You do not need a wallet to follow it.",
    },
    {
      id: "search",
      path: routes.markets,
      target: '[data-tour="search"]',
      title: "Search any listed token",
      body: "Type a company, a ticker or a mint address, then open the result. The search bar stays at the top of every app page.",
    },
    {
      id: "markets",
      path: routes.markets,
      target: '[data-tour="market-filters"]',
      title: "Browse the markets",
      body: "Filter listings by issuer or type, and sort by volume, price or 24h change. The bookmark on a row adds it to your watchlist.",
    },
    ...(stockPath
      ? [
          {
            id: "chart",
            path: stockPath,
            target: '[data-tour="chart"]',
            title: "Look into a stock",
            body: "Each stock page has a live token chart from a third-party provider. Company facts, research and news follow further down.",
          },
          {
            id: "trade",
            path: stockPath,
            target: "#trade",
            title: "Buy or practice",
            body: "A mainnet spot purchase uses real funds, and you review and sign it in your wallet. Paper practice uses observed prices and moves no money.",
          },
        ]
      : []),
    {
      id: "baskets",
      path: routes.baskets,
      target: '[data-tour="baskets"]',
      title: "Buy a theme as a basket",
      body: "A basket is a published list of companies and weights. Open one to see what it holds before you buy.",
    },
    {
      id: "builder",
      path: routes.baskets,
      target: '[data-tour="basket-builder"]',
      title: "Build your own basket",
      body: "Choose the stocks and set the weight of each one.",
    },
    {
      id: "creators",
      path: routes.creators,
      target: '[data-tour="creators"]',
      title: "See creator baskets",
      body: "Invited creators publish baskets signed by their wallet. Ovelo does not review or endorse them.",
    },
    {
      id: "watchlist",
      path: routes.watchlist,
      target: '[data-tour="watchlist"]',
      title: "Keep a watchlist",
      body: "Stocks you bookmark appear here. The list is saved in this browser only.",
    },
    {
      id: "portfolio",
      path: routes.portfolio,
      target: '[data-tour="portfolio"]',
      title: "Track what you own",
      body: "Connect a wallet to see its holdings, allocation, orders, and profit and loss.",
    },
    {
      id: "get-started",
      path: routes.getStarted,
      target: '[data-tour="get-started"]',
      title: "Ready when you are",
      body: "This page takes you from connecting a wallet to a first purchase. Reopen the tour with Guide at the top of any app page.",
    },
  ];
}
