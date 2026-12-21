import { cn } from "@ovelo/ui";
import type { ReactNode } from "react";

/**
 * Presentational pieces shared by the trade ticket and its review (redesign TicketParts).
 * Markup only: no amounts are computed here.
 */

/** One side of a ticket: a raised panel holding a field and its footer line. */
export function TicketSide({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-tile border border-line bg-raised p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Big amount field. `data-ticket-amount` lets the sticky Buy bar focus it. */
export const amountInputClass =
  "focus-ring w-full min-w-0 rounded-control border border-border-strong bg-surface px-4 py-3 font-display text-[1.5rem] leading-tight tabular-nums text-ink caret-accent placeholder:text-muted hover:not-disabled:border-ink disabled:cursor-not-allowed disabled:opacity-50";

/** Funding-token select, styled to sit next to the amount field. */
export const selectClass =
  "focus-ring min-h-(--ovelo-control-height) w-full cursor-pointer rounded-full border border-line bg-raised-2 px-4 text-small font-medium text-ink hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-50";

export function FinePrint({ children }: { children: ReactNode }) {
  return <p className="text-caption leading-body text-muted">{children}</p>;
}
