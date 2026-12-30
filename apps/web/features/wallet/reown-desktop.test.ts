// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { REOWN_FEATURED_WALLET_IDS } from "./reown";

const kit = vi.hoisted(() => ({
  mobile: false,
  redirect: vi.fn(),
  goBack: vi.fn(),
  util: {} as {
    handleMobileDeeplinkRedirect: (id: string, chain: string) => void;
  },
}));
vi.mock("@reown/appkit-controllers", () => ({
  CoreHelperUtil: { isMobile: () => kit.mobile },
  MobileWalletUtil: kit.util,
  RouterController: { goBack: kit.goBack },
}));

const [PHANTOM, SOLFLARE] = REOWN_FEATURED_WALLET_IDS;
const open = vi.fn();

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal("open", open);
  delete (window as { phantom?: unknown }).phantom;
  kit.mobile = false;
  kit.util.handleMobileDeeplinkRedirect = kit.redirect;
  (await import("./stack/reown-desktop")).keepDesktopOnPage();
});

const pick = (id: string) => {
  kit.util.handleMobileDeeplinkRedirect(id, "solana");
  vi.runAllTimers();
};

describe("keepDesktopOnPage", () => {
  it("keeps the wallet app links on phones", () => {
    kit.mobile = true;
    pick(PHANTOM);
    pick(SOLFLARE);
    expect(kit.redirect).toHaveBeenCalledTimes(2);
    expect(open).not.toHaveBeenCalled();
  });

  it("offers Phantom's download in a new tab on a desktop without it", () => {
    pick(PHANTOM);
    expect(kit.redirect).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith(
      "https://phantom.com/download",
      "_blank",
      "noopener,noreferrer",
    );
    expect(kit.goBack).toHaveBeenCalledOnce();
  });

  it("lets AppKit's own screen handle Solflare and an installed Phantom on a desktop", () => {
    pick(SOLFLARE);
    (window as { phantom?: unknown }).phantom = {};
    pick(PHANTOM);
    expect(kit.redirect).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(kit.goBack).not.toHaveBeenCalled();
  });
});
