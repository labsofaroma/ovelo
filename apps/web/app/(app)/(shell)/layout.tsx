import { Suspense, type ReactNode } from "react";
import { BetaBanner } from "@/features/beta/components/BetaBanner";
import { MarketTicker } from "@/features/markets/components/MarketTicker";
import { SiteFooter } from "@/features/shared/components/SiteFooter";
import { AppShell } from "@/features/shell/AppShell";
import { WalletBoundary } from "@/features/wallet/WalletBoundary";

/**
 * Product pages, drawn inside the app frame (left sidebar on wide screens, tab bar on phones). The
 * `(app)` group layout above already loads the Tailwind v4 entry and the theme script.
 */
export default function V1AppLayout({ children }: { children: ReactNode }) {
  return (
    <WalletBoundary>
      <AppShell
        ticker={
          // A slow market refresh never holds the page; the empty line keeps its height meanwhile.
          <Suspense fallback={<div className="h-13 border-b border-line" />}>
            <MarketTicker />
          </Suspense>
        }
        banner={<BetaBanner />}
        footer={<SiteFooter />}
      >
        {children}
      </AppShell>
    </WalletBoundary>
  );
}
