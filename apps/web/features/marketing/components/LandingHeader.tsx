import { Brand } from "@ovelo/ui";
import { SearchBar } from "../../search/SearchBar";
import { routes } from "../../shared/routes";
import styles from "./LandingHeader.module.css";
import { LandingLink as Link } from "./client";

const NAV = [
  { href: routes.markets, label: "Markets" },
  { href: routes.baskets, label: "Baskets" },
  // Invest hidden: recurring is off the frontend until mainnet recurring ships (see _invest).
  // { href: routes.invest, label: "Recurring" },
  { href: routes.portfolio, label: "Portfolio" },
] as const;

/**
 * The landing header: Ovelo lockup, nav pill, token search, the guided tour, "Launch app" and the
 * phone menu.
 */
export function LandingHeader() {
  return (
    <header className={styles.header}>
      <Brand className={styles.brand} href={routes.home} LinkComponent={Link} />
      <nav className={styles.nav} aria-label="Primary">
        {NAV.map(({ href, label }) => (
          <Link key={href} className={styles.navLink} href={href}>
            {label}
          </Link>
        ))}
        <a className={styles.navLink} href="#how-it-works">
          How it works
        </a>
      </nav>
      <div className={styles.actions}>
        <SearchBar className={styles.search} />
        <Link className={styles.button} href={routes.guide}>
          Guide
        </Link>
        <details className={styles.menu}>
          <summary className={styles.menuButton} aria-label="Open menu">
            <svg
              width={18}
              height={12}
              viewBox="0 0 18 12"
              fill="none"
              stroke="#f4f4f6"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M0 1h18M0 6h18M0 11h18"></path>
            </svg>
          </summary>
          <div className={styles.menuPanel}>
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
            <a href="#how-it-works">How it works</a>
          </div>
        </details>
        <Link className={`lp-cta ${styles.button}`} href={routes.markets}>
          Launch app
        </Link>
      </div>
    </header>
  );
}
