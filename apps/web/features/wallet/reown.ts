/**
 * Reown AppKit session markers. Kept free of the AppKit SDK so WalletBoundary can decide
 * whether to restore a session without loading the wallet stack.
 */

export const REOWN_NAMESPACES_KEY = "@appkit/connected_namespaces";

/**
 * WalletConnect explorer IDs for the Solana wallets already named in the install guides.
 * They are the first choices on the Reown connect screen. Other wallets stay under Search Wallet.
 */
export const REOWN_FEATURED_WALLET_IDS = [
  "a797aa35c0fadbfc1a53e7f675162ed5226968b44a19ee3d24385c64d1d3c393", // Phantom
  "1ca0bdd4747578705b1939af023d120677c64fe6ca76add81fda36e350605e79", // Solflare
  "2bd8c14e035c2d48f184aaa168559e86b0e3433228d3c4075900a221785019b0", // Backpack
] as const;

/** Public Reown / WalletConnect project ID, or null when it is unset or malformed. */
export function reownProjectId(
  value = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID,
): string | null {
  const id = value?.trim() ?? "";
  return /^[0-9a-f]{32}$/.test(id) ? id : null;
}

/** True when AppKit previously stored a Solana connection in this browser. */
export function reownSessionStored(
  storage: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined"
    ? null
    : localStorage,
): boolean {
  if (!storage) return false;
  try {
    const namespaces = storage.getItem(REOWN_NAMESPACES_KEY);
    return Boolean(namespaces?.split(",").includes("solana"));
  } catch {
    return false;
  }
}
