"use client";

import {
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { idleWallet, WalletContext, type WalletState } from "./context";
import { mainnetConfig, storageKey, type ClusterConfig } from "./cluster";
import { reownProjectId, reownSessionStored } from "./reown";

/**
 * Hosts one wallet session. Renders immediately with an "idle" wallet; the stack is fetched
 * only when the user asks to connect, or after the page is idle when a previous session exists.
 * A nested boundary for the same cluster reuses the parent session, so the navbar button and
 * every page share one connection. `/invest` passes its own cluster and mounts a separate stack.
 */
type StackProps = {
  children: ReactNode;
  initiallyOpen?: boolean;
  cluster: ClusterConfig;
};

const E2E = process.env.NEXT_PUBLIC_OVELO_E2E_WALLET === "true";
const DEFAULT_CLUSTER = mainnetConfig(process.env.NEXT_PUBLIC_SOLANA_RPC_URL);

async function loadStack(
  cluster: ClusterConfig,
): Promise<{ Stack: ComponentType<StackProps> }> {
  // The env comparison is written inline (not through E2E) on purpose: Next replaces
  // NEXT_PUBLIC_* with literals, webpack then evaluates the condition at compile time and does
  // not even parse the dead import, so no E2E chunk is emitted when it is off. The client-secret
  // scan (scripts/check-client-secrets.mjs) fails a production build otherwise.
  if (process.env.NEXT_PUBLIC_OVELO_E2E_WALLET === "true")
    return { Stack: (await import("./stack/E2EStack")).default };
  // Mainnet uses Reown AppKit when the public project ID is configured. Other clusters keep
  // the Wallet Standard stack, which checks that cluster's genesis.
  if (cluster.cluster === "mainnet" && reownProjectId()) {
    const stack = await import("./stack/ReownStack");
    return { Stack: stack.default as ComponentType<StackProps> };
  }
  const stack = await import("./stack/WalletStack");
  return { Stack: stack.default as ComponentType<StackProps> };
}

function hadSession(cluster: ClusterConfig): boolean {
  try {
    if (
      cluster.cluster === "mainnet" &&
      reownProjectId() &&
      reownSessionStored()
    )
      return true;
    return Boolean(localStorage.getItem(storageKey(cluster.cluster)));
  } catch {
    return false;
  }
}

function WalletHost({
  children,
  cluster,
}: {
  children: ReactNode;
  cluster: ClusterConfig;
}) {
  const [want, setWant] = useState<"no" | "restore" | "open">("no");
  const [loaded, setLoaded] = useState<Awaited<
    ReturnType<typeof loadStack>
  > | null>(null);

  useEffect(() => {
    if (E2E || hadSession(cluster)) {
      // Yield once so the shell can paint, then restore. A longer wait left portfolio and
      // other wallet pages looking disconnected while the previous session was still stored.
      const timer = globalThis.setTimeout(
        () => setWant((w) => (w === "no" ? "restore" : w)),
        0,
      );
      return () => globalThis.clearTimeout(timer);
    }
  }, [cluster]);

  useEffect(() => {
    if (want === "no" || loaded) return;
    let live = true;
    void loadStack(cluster).then((stack) => {
      if (live) setLoaded(stack);
    });
    return () => {
      live = false;
    };
  }, [want, loaded, cluster]);

  const idle = useMemo<WalletState>(
    () => ({
      ...idleWallet,
      hosted: true,
      cluster: cluster.cluster,
      status: want === "no" ? "idle" : "loading",
      open: () => setWant("open"),
    }),
    [want, cluster.cluster],
  );

  if (!loaded)
    return (
      <WalletContext.Provider value={idle}>{children}</WalletContext.Provider>
    );
  const { Stack } = loaded;
  return (
    <Stack initiallyOpen={want === "open"} cluster={cluster}>
      {children}
    </Stack>
  );
}

/**
 * `cluster` defaults to mainnet. Only `/invest` passes another one (devnet, or localnet in a
 * test build), built by its server page; each cluster gets its own storage key and stack.
 */
export function WalletBoundary({
  children,
  cluster = DEFAULT_CLUSTER,
}: {
  children: ReactNode;
  cluster?: ClusterConfig;
}) {
  const parent = useContext(WalletContext);
  if (parent.hosted && parent.cluster === cluster.cluster) return children;
  return <WalletHost cluster={cluster}>{children}</WalletHost>;
}
