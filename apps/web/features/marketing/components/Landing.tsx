import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingSections } from "./LandingSections";
import "./landing-page.css";

/**
 * The landing page from the frontend redesign: hero with floating stock chips and illustrative
 * basket cards (each labelled as illustrative), "Built with", how it works and the tools. The page
 * draws its own header and footer, so its route group has no SiteHeader or SiteFooter.
 */
export function Landing() {
  return (
    <div className="lp lp-s1">
      <main id="main-content">
        <LandingHero />
        <LandingSections />
      </main>
      <LandingFooter />
    </div>
  );
}
