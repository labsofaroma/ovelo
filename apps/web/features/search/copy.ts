export const searchCopy = {
  label: "Search tokens by company, ticker or mint address",
  placeholder: "Search tokens",
  shortcut: "⌘K",
  results: "Search results",
  popular: "Highest 24h volume",
  loading: "Searching…",
  unavailable: "Search is unavailable right now. Try again in a moment.",
  empty: (query: string) => `No listing matches “${query}”.`,
  scope:
    "Ovelo lists tokenized stocks from xStocks, PreStocks and Backpack. Other Solana tokens are not listed.",
  count: (shown: number, total: number) =>
    total > shown ? `Top ${shown} of ${total} matches` : `${total} found`,
} as const;
