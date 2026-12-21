import type { ReactNode } from "react";

/**
 * The landing page draws its own header and footer (Landing.tsx), in its own style.
 */
export default function LandingLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-bg text-ink">{children}</div>;
}
