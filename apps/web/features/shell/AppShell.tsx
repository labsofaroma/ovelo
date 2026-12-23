"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import {
  MobileTabBar,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarGroup,
  SidebarLink,
  cn,
} from "@ovelo/ui";
import { SearchBar } from "../search/SearchBar";
import { pageContainer } from "../shared/styles";
import { GuideButton } from "../tour/GuideButton";
import { ConnectButton } from "../wallet/ConnectButton";
import { AccountMenu } from "./AccountMenu";
import { AppBrand } from "./AppBrand";
import { shell } from "./copy";
import { isActive, primaryNav, secondaryNav } from "./navigation";

/**
 * The app frame: a top bar with the token search and the guide on every screen; a fixed left
 * sidebar on wide screens; a bottom tab bar and "More" sheet on phones. `ticker` sits
 * right under the top bar, `banner` above the content and `footer` below it, all inside the
 * content column.
 */
export function AppShell({
  children,
  ticker,
  banner,
  footer,
}: {
  children: ReactNode;
  ticker?: ReactNode;
  banner?: ReactNode;
  footer?: ReactNode;
}) {
  const path = usePathname() ?? "";
  const [moreOpen, setMoreOpen] = useState(false);
  // Stock charts sit in a two-column trade layout, so this route uses the full content column.
  const wide = path.startsWith("/stock/");

  useEffect(() => setMoreOpen(false), [path]);

  return (
    <div
      className={cn(
        "min-h-dvh bg-bg",
        wide && "[--ovelo-content-max:none] md:[--ovelo-gutter:2rem]",
      )}
    >
      {/* `contents`: the sticky bar must stick within the whole page, not within this wrapper. */}
      <div data-ui="v2" className="contents">
        <Sidebar
          label={shell.nav.label}
          brand={<AppBrand />}
          footer={<AccountMenu />}
        >
          <SidebarGroup label={shell.nav.groups.invest}>
            {primaryNav.map(({ href, label, icon }) => (
              <SidebarLink
                key={href}
                href={href}
                icon={icon}
                active={isActive(path, href)}
                LinkComponent={Link}
              >
                {label}
              </SidebarLink>
            ))}
          </SidebarGroup>
          <SidebarGroup label={shell.nav.groups.you}>
            {secondaryNav.map(({ href, label, icon }) => (
              <SidebarLink
                key={href}
                href={href}
                icon={icon}
                active={isActive(path, href)}
                LinkComponent={Link}
              >
                {label}
              </SidebarLink>
            ))}
          </SidebarGroup>
        </Sidebar>

        <header
          data-app-header=""
          className="sticky top-0 z-sticky border-b border-line bg-bg/90 backdrop-blur-md lg:ml-(--ovelo-sidebar-width)"
        >
          <div className={cn(pageContainer, "flex h-16 items-center gap-2")}>
            <AppBrand className="mr-1 max-md:[&>span:last-child]:hidden lg:hidden" />
            {/* On phones the focused field takes the whole bar, so there is room to type. */}
            <SearchBar className="peer flex-1 max-md:w-11 max-md:flex-none max-md:focus-within:absolute max-md:focus-within:inset-x-4 max-md:focus-within:z-10 max-md:focus-within:w-auto md:max-w-xl" />
            <div className="ml-auto flex items-center gap-2 max-md:peer-focus-within:invisible">
              {/* Invest uses its own devnet wallet, so that page keeps its own control. */}
              {path.startsWith("/invest") ? null : <ConnectButton />}
              <GuideButton />
              {/* Phones already reach Settings from More; the account chip returns from sm. */}
              <div className="max-sm:hidden lg:hidden">
                <AccountMenu compact />
              </div>
            </div>
          </div>
        </header>
      </div>

      <div className="flex min-h-dvh flex-col lg:pl-(--ovelo-sidebar-width)">
        {ticker}
        {banner}
        {/* Each page renders its own <main id="main-content"> (skip link target). */}
        <div data-ui="v2" className="w-full flex-1 pt-5 pb-8 md:pt-8">
          {children}
        </div>
        <div className="pb-24 lg:pb-0">{footer}</div>
      </div>

      <div data-ui="v2">
        <MobileTabBar
          label={shell.nav.mobileLabel}
          LinkComponent={Link}
          tabs={primaryNav.map(({ href, label, icon }) => ({
            href,
            label,
            icon,
            active: isActive(path, href),
          }))}
          extra={
            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger
                aria-label={shell.more.open}
                className="flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-control text-micro font-medium text-muted focus-ring"
              >
                <MoreHorizontal className="size-5" aria-hidden />
                {shell.nav.more}
              </SheetTrigger>
              <SheetContent
                data-ui="v2"
                side="bottom"
                className="flex flex-col gap-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
              >
                <SheetTitle className="font-display text-title">
                  {shell.more.title}
                </SheetTitle>
                <ul className="flex flex-col gap-1">
                  {secondaryNav.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={isActive(path, href) ? "page" : undefined}
                        className="flex min-h-12 items-center gap-3 rounded-full px-4 text-small text-ink hover:bg-raised focus-ring aria-[current=page]:bg-raised-2"
                      >
                        <Icon className="size-4.5 text-muted" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </SheetContent>
            </Sheet>
          }
        />
      </div>
    </div>
  );
}
