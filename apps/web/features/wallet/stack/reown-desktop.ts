import {
  CoreHelperUtil,
  MobileWalletUtil,
  RouterController,
} from "@reown/appkit-controllers";
import { WALLET_INSTALL_GUIDES } from "../onboarding";
import { REOWN_FEATURED_WALLET_IDS } from "../reown";

/**
 * AppKit 2.0.0 opens Phantom and Solflare through their phone "browse" links without checking that
 * it runs on a phone. On a desktop without the extension that replaced the whole page with the
 * wallet's website, and nobody got connected. Phones keep the links. On a desktop Solflare goes on
 * to AppKit's own "Not Detected" screen with its install link; Phantom would get a QR code it
 * cannot scan, so its download page opens in a new tab and the wallet list stays.
 */
const [PHANTOM_ID] = REOWN_FEATURED_WALLET_IDS;
const PHANTOM_DOWNLOAD = WALLET_INSTALL_GUIDES.find(
  (guide) => guide.name === "Phantom",
)!.href;

let installed = false;

export function keepDesktopOnPage(): void {
  if (installed) return;
  installed = true;
  const openOnPhone = MobileWalletUtil.handleMobileDeeplinkRedirect;
  MobileWalletUtil.handleMobileDeeplinkRedirect = (id, namespace, options) => {
    if (CoreHelperUtil.isMobile()) {
      openOnPhone(id, namespace, options);
      return;
    }
    if (id !== PHANTOM_ID || "phantom" in window) return;
    window.open(PHANTOM_DOWNLOAD, "_blank", "noopener,noreferrer");
    // AppKit opens a QR code Phantom cannot scan right after this call: return to the list.
    setTimeout(() => RouterController.goBack(), 0);
  };
}
