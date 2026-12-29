import Link from "next/link";
import { Brand, OVELO_TOKEN } from "@ovelo/ui";
import { PrivacyChoicesButton } from "../../shared/components/PrivacyChoicesButton";
import { routes } from "../../shared/routes";
import {
  footerColumns,
  footerShortcuts,
  footerSocials,
  type FooterItem,
} from "../content/footer";
import styles from "./LandingFooter.module.css";
import { BrandLogos } from "../../shared/components/BrandLogo";

function Item({ item, pill = false }: { item: FooterItem; pill?: boolean }) {
  const shape = pill ? styles.pill : styles.link;
  const logo = <BrandLogos text={item.label} size={pill ? 18 : 16} />;
  if (!item.href)
    return (
      <span className={`${shape} ${styles.soon}`}>
        {logo}
        {item.label} <span className={styles.tag}>Soon</span>
      </span>
    );
  if (item.href.startsWith("https://"))
    return (
      <a
        className={shape}
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {logo}
        {item.label}
      </a>
    );
  // Static files, not pages the router can render. PDFs open in the browser viewer.
  if (
    item.href.endsWith(".txt") ||
    item.href.endsWith(".pdf") ||
    item.href.endsWith(".zip")
  )
    return (
      <a
        className={shape}
        href={item.href}
        {...(item.href.endsWith(".pdf")
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
        {...(item.href.endsWith(".zip") ? { download: true } : {})}
      >
        {item.label}
      </a>
    );
  return (
    <Link className={shape} href={item.href}>
      {item.label}
    </Link>
  );
}

/** The landing's own footer: brand, socials, link columns and the legal line. */
export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div>
            <Brand href={routes.home} LinkComponent={Link} />
            <p className={styles.tagline}>
              Tokenized stocks and baskets on Solana, bought from your own
              wallet.
            </p>
            <ul className={styles.socials} aria-label="Social channels">
              {footerSocials.map((item) => (
                <li key={item.label}>
                  <Item item={item} pill />
                </li>
              ))}
            </ul>
          </div>
          <nav className={styles.columns} aria-label="Footer">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h2 className={styles.heading}>{column.title}</h2>
                <ul className={styles.list}>
                  {column.items.map((item) => (
                    <li key={item.label}>
                      <Item item={item} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className={styles.bottom}>
          <div>
            <p className={styles.copyright}>© 2026 Ovelo</p>
            <p className={styles.token}>
              {OVELO_TOKEN.ticker} CA: {OVELO_TOKEN.mint}
            </p>
            <p className={styles.token}>Pair: {OVELO_TOKEN.pair}</p>
            <p className={styles.risk}>
              Tokenized stocks carry market, liquidity, issuer and network risk.
              Nothing here is investment advice.
            </p>
          </div>
          <ul className={styles.shortcuts}>
            {footerShortcuts.map((item) => (
              <li key={item.label}>
                <Item item={item} />
              </li>
            ))}
            <li>
              <PrivacyChoicesButton className={styles.link} />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
