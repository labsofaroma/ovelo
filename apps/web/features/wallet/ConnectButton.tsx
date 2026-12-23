"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuAnchorItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  buttonClassName,
  cn,
} from "@ovelo/ui";
import { Check, ChevronDown, Copy, Wallet2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { routes } from "../shared/routes";
import { WRONG_NETWORK_SHORT } from "./cluster";
import { shortAddress, useWallet } from "./context";

const CUSTODY = "Ovelo never holds your keys or funds.";

const triggerClass =
  "inline-flex min-h-(--ovelo-control-height-compact) max-w-full shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 text-caption font-medium leading-snug tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,border-color] motion-base focus-ring max-md:min-h-(--ovelo-control-height)";

/** Connect, connected, and wrong-network control. Disconnect is a separate menu action. */
export function ConnectButton({ className }: { className?: string }) {
  const wallet = useWallet();
  if (wallet.status === "connected" && wallet.signer)
    return (
      <WalletMenu
        address={wallet.signer.address}
        className={className}
        onDisconnect={wallet.disconnect}
      />
    );
  if (wallet.status === "wrong-network")
    return (
      <WrongNetworkMenu
        label={WRONG_NETWORK_SHORT[wallet.cluster]}
        detail={wallet.error}
        className={className}
        onDisconnect={wallet.disconnect}
      />
    );
  const busy = wallet.status === "loading" || wallet.status === "connecting";
  return (
    <Button
      variant="solid"
      size="sm"
      className={cn("shrink-0", className)}
      loading={busy}
      onClick={wallet.open}
      aria-label={busy ? "Connecting…" : "Connect wallet"}
    >
      {busy ? (
        "Connecting…"
      ) : (
        <>
          <Wallet2 className="size-4" aria-hidden />
          <span className="md:hidden">Connect</span>
          <span className="max-md:hidden">Connect wallet</span>
        </>
      )}
    </Button>
  );
}

function WalletMenu({
  address,
  className,
  onDisconnect,
}: {
  address: string;
  className?: string;
  onDisconnect: () => void;
}) {
  const short = shortAddress(address);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${short} · Wallet connected`}
        className={cn(
          triggerClass,
          "border-line bg-raised-2 text-ink hover:border-border-strong",
          className,
        )}
      >
        <span className="size-1.5 shrink-0 rounded-full bg-up" aria-hidden />
        <span className="font-mono">{short}</span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent data-ui="v2" align="end">
        <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
          <p className="text-caption font-medium text-ink">Connected</p>
          <p className="font-mono text-caption break-all text-ink">{address}</p>
          <p className="text-caption text-muted">{CUSTODY}</p>
        </div>
        <DropdownMenuSeparator />
        <CopyAddressItem address={address} />
        <DropdownMenuAnchorItem render={<Link href={routes.portfolio} />}>
          Portfolio
        </DropdownMenuAnchorItem>
        <DropdownMenuItem onClick={onDisconnect}>Disconnect</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function WrongNetworkMenu({
  label,
  detail,
  className,
  onDisconnect,
}: {
  label: string;
  detail: string | null;
  className?: string;
  onDisconnect: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        className={cn(
          buttonClassName({ variant: "danger", size: "sm" }),
          "shrink-0",
          className,
        )}
      >
        {label}
        <ChevronDown className="size-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent data-ui="v2" align="end">
        <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
          <p className="text-caption font-medium text-ink">{label}</p>
          {detail ? <p className="text-caption text-muted">{detail}</p> : null}
          <p className="text-caption text-muted">{CUSTODY}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onDisconnect}>Disconnect</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CopyAddressItem({ address }: { address: string }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (copied === "idle") return;
    const timer = window.setTimeout(() => setCopied("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <DropdownMenuItem
      closeOnClick={false}
      onClick={() => {
        void navigator.clipboard.writeText(address).then(
          () => setCopied("copied"),
          () => setCopied("failed"),
        );
      }}
    >
      {copied === "copied" ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
      {copied === "copied"
        ? "Copied"
        : copied === "failed"
          ? "Copy failed"
          : "Copy address"}
    </DropdownMenuItem>
  );
}
