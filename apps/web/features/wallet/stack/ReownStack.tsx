"use client";

import {
  createAppKit,
  useAppKitAccount,
  useAppKitProvider,
  type AppKit,
} from "@reown/appkit/react";
import { SolanaAdapter } from "@reown/appkit-adapter-solana/react";
import { solana, type AppKitNetwork } from "@reown/appkit/networks";
import { VersionedTransaction } from "@solana/web3.js";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { WalletContext, type Signer, type WalletState } from "../context";
import {
  accountOnCluster,
  CHAIN_ID,
  confirmClusterGenesis,
  wrongNetworkMessage,
  type ClusterConfig,
} from "../cluster";
import { REOWN_FEATURED_WALLET_IDS, reownProjectId } from "../reown";
import { keepDesktopOnPage } from "./reown-desktop";
import {
  messageSignerFor,
  signWithProvider,
  standardWalletOf,
  versionsFor,
  type ReownProvider,
} from "./reown-signing";

/**
 * Mainnet wallet bridge through Reown AppKit. AppKit lists browser wallets and, with the
 * public project ID, WalletConnect phone wallets. The user's own wallet signs. Email, social
 * and embedded wallets stay off. Invest keeps its own cluster stack.
 */

let modal: AppKit | null = null;
// AppKit's network type is tied to its own viem copy; the runtime object is the Solana mainnet.
const mainnet = solana as unknown as AppKitNetwork;

function ensureAppKit(rpcUrl: string): AppKit {
  if (modal) return modal;
  const projectId = reownProjectId();
  if (!projectId) throw new Error("Reown project ID is not configured.");
  keepDesktopOnPage();
  const origin = window.location.origin;
  modal = createAppKit({
    adapters: [new SolanaAdapter()],
    networks: [mainnet],
    defaultNetwork: mainnet,
    projectId,
    metadata: {
      name: "Ovelo",
      description: "Tokenized stocks and baskets on Solana",
      url: origin,
      icons: [`${origin}/icon.svg`],
    },
    customRpcUrls: {
      "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp": [{ url: rpcUrl }],
    },
    features: {
      analytics: false,
      email: false,
      socials: false,
      swaps: false,
      onramp: false,
      history: false,
    },
    enableNetworkSwitch: false,
    allWallets: "SHOW",
    featuredWalletIds: [...REOWN_FEATURED_WALLET_IDS],
    themeMode: "dark",
    themeVariables: {
      "--apkt-accent": "#e8e8ea",
      "--apkt-color-mix": "#e8e8ea",
      "--apkt-color-mix-strength": 10,
      "--apkt-font-family":
        'Manrope, Inter, "Avenir Next", "Segoe UI", Helvetica, Arial, sans-serif',
      "--apkt-border-radius-master": "10px",
      "--apkt-z-index": 210,
      "--apkt-qr-color": "#e8e8ea",
    },
  });
  return modal;
}

function Bridge({
  children,
  initiallyOpen,
  cluster,
}: {
  children: ReactNode;
  initiallyOpen: boolean;
  cluster: ClusterConfig;
}) {
  const appKit = ensureAppKit(cluster.rpcUrl);
  const account = useAppKitAccount({ namespace: "solana" });
  const { walletProvider } = useAppKitProvider<ReownProvider>("solana");
  const [network, setNetwork] = useState<"checking" | "ok" | "wrong">(
    "checking",
  );

  useEffect(() => {
    let live = true;
    void confirmClusterGenesis(cluster).then((ok) => {
      if (live) setNetwork(ok ? "ok" : "wrong");
    });
    return () => {
      live = false;
    };
  }, [cluster]);

  useEffect(() => {
    if (initiallyOpen) void appKit.open({ view: "Connect" });
  }, [appKit, initiallyOpen]);

  const address = account.address ?? null;
  const provider = walletProvider;
  const wallet = standardWalletOf(provider);
  const standardAccount = wallet?.accounts.find(
    (item) => item.address === address,
  );

  const signer = useMemo((): Signer | null => {
    if (!account.isConnected || !address || !provider) return null;
    const versions = versionsFor(provider, address);
    if (versions.length === 0) return null;
    return {
      address,
      kind: wallet ? "standard" : "adapter",
      cluster: cluster.cluster,
      supportedTransactionVersions: versions,
      signMessage: messageSignerFor(provider, address),
      signTransactions: (unsigned, version) =>
        signWithProvider({
          provider,
          address,
          unsigned,
          version,
          chain: CHAIN_ID[cluster.cluster],
          deserializeV0: (bytes) => VersionedTransaction.deserialize(bytes),
        }),
    };
  }, [account.isConnected, address, provider, wallet, cluster.cluster]);

  const wrongAccount = Boolean(
    standardAccount &&
    !accountOnCluster(standardAccount.chains, cluster.cluster),
  );
  const connecting =
    account.status === "connecting" || account.status === "reconnecting";
  const status: WalletState["status"] =
    network === "wrong" || wrongAccount
      ? "wrong-network"
      : network === "checking"
        ? "loading"
        : signer
          ? "connected"
          : connecting
            ? "connecting"
            : "disconnected";

  const value = useMemo<WalletState>(
    () => ({
      hosted: true,
      cluster: cluster.cluster,
      status,
      signer: status === "connected" ? signer : null,
      options: [],
      error:
        status === "wrong-network"
          ? wrongNetworkMessage(cluster.cluster)
          : account.isConnected && !signer && network === "ok"
            ? "This wallet cannot sign transactions."
            : null,
      open: () => {
        void appKit.open({ view: "Connect" });
      },
      select: () => {
        void appKit.open({ view: "Connect" });
      },
      disconnect: () => {
        void appKit.disconnect("solana").catch(() => {});
      },
    }),
    [status, signer, account.isConnected, network, appKit, cluster.cluster],
  );

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export default function ReownStack({
  children,
  initiallyOpen = false,
  cluster,
}: {
  children: ReactNode;
  initiallyOpen?: boolean;
  cluster: ClusterConfig;
}) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      ensureAppKit(cluster.rpcUrl);
      setReady(true);
    } catch {
      setError("Wallet connection is unavailable right now.");
    }
  }, [cluster.rpcUrl]);

  const pending = useMemo<WalletState>(
    () => ({
      hosted: true,
      cluster: cluster.cluster,
      status: error ? "disconnected" : "loading",
      signer: null,
      options: [],
      error,
      open: () => {},
      select: () => {},
      disconnect: () => {},
    }),
    [cluster.cluster, error],
  );

  if (!ready)
    return (
      <WalletContext.Provider value={pending}>
        {children}
      </WalletContext.Provider>
    );
  return (
    <Bridge initiallyOpen={initiallyOpen} cluster={cluster}>
      {children}
    </Bridge>
  );
}
