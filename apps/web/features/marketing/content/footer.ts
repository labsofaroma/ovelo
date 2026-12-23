import { OVELO_PUBLIC } from "@ovelo/ui";
import { routes } from "../../shared/routes";

/**
 * The landing footer as data. An entry without `href` has no published destination yet: it renders
 * as plain text marked "Soon", never as a link. To publish one, add its real URL here.
 */
export type FooterItem = { label: string; href?: string };

const REPOSITORY = OVELO_PUBLIC.github;

const x: FooterItem = { label: "X", href: OVELO_PUBLIC.x };
const telegram: FooterItem = { label: "Telegram", href: OVELO_PUBLIC.telegram };
const discord: FooterItem = { label: "Discord", href: OVELO_PUBLIC.discord };
const linkedin: FooterItem = { label: "LinkedIn" };
const github: FooterItem = { label: "GitHub", href: REPOSITORY };
const litepaper: FooterItem = { label: "Litepaper", href: "/litepaper.pdf" };
const pitchDeck: FooterItem = { label: "Pitch deck", href: "/pitch-deck.pdf" };
const dexScreener: FooterItem = { label: "DexScreener" };

/** $OVELO has not launched. Set `address` to the real mint, and only then, to show it. */
export const footerToken: { symbol: string; address?: string } = {
  symbol: "$OVELO",
};

export const footerSocials = [x, telegram, discord, github, linkedin];

export const footerColumns: { title: string; items: FooterItem[] }[] = [
  {
    title: "Product",
    items: [
      { label: "App", href: routes.markets },
      { label: "Baskets", href: routes.baskets },
      { label: "Portfolio", href: routes.portfolio },
      { label: "Stake" },
      { label: "Buy $OVELO" },
      { label: "Chart" },
      { label: "Team", href: routes.team },
      { label: "Blog" },
      { label: "Docs", href: `${REPOSITORY}#readme` },
    ],
  },
  {
    title: "Resources",
    items: [
      litepaper,
      pitchDeck,
      { label: "Brand kit", href: "/brand-kit.zip" },
      dexScreener,
      { label: "llms.txt", href: "/llms.txt" },
      { label: "Demo video", href: OVELO_PUBLIC.demo },
      { label: "Get started", href: routes.getStarted },
    ],
  },
  {
    title: "Community",
    items: [
      { label: "Ambassadors", href: routes.ambassadors },
      { label: "Creators", href: routes.creators },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Terms", href: routes.terms },
      { label: "Privacy", href: routes.privacy },
      { label: "Cookies", href: `${routes.privacy}#cookies` },
      { label: "Risk disclosure", href: `${routes.terms}#risks` },
    ],
  },
];

export const footerShortcuts: FooterItem[] = [{ label: "Buy on Pump.fun" }];
