import { LandingImage as Image } from "./client";
import styles from "./ProductHuntBadge.module.css";

export const PRODUCT_HUNT_REVIEW_URL =
  "https://www.producthunt.com/products/ovelo/reviews/new?utm_source=badge-product_review&utm_medium=badge";

/**
 * Product Hunt's own review badge. The SVG is served from this site because the CSP `img-src`
 * does not allow Product Hunt's image host.
 */
export function ProductHuntBadge() {
  return (
    <a
      className={styles.badge}
      href={PRODUCT_HUNT_REVIEW_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Image
        src="/images/product-hunt-review.svg"
        alt="Leave a review on Product Hunt (opens in a new tab)"
        width={250}
        height={54}
        unoptimized
      />
    </a>
  );
}
