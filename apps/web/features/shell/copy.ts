/** Wording for the app frame (sidebar, phone bars, account menu). */
export const shell = {
  nav: {
    label: "Main navigation",
    mobileLabel: "Mobile navigation",
    groups: { invest: "Invest", you: "You" },
    markets: "Markets",
    baskets: "Baskets",
    invest: "Invest (devnet)",
    portfolio: "Portfolio",
    watchlist: "Watchlist",
    activity: "Activity",
    creators: "Creators",
    settings: "Settings",
    more: "More",
  },
  account: {
    open: "Open account menu",
    title: "Your account",
    hint: "Wallet",
    prompt: "Browse freely. Connect a wallet when you want to buy.",
    custody: "Assets stay in your wallet. Ovelo never holds them.",
    getStarted: "Get started",
    portfolio: "Portfolio",
    settings: "Account & settings",
    terms: "Terms & policies",
  },
  more: { title: "More", open: "Open more pages" },
} as const;
