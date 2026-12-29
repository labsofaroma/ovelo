import { OVELO_PUBLIC, OVELO_TOKEN } from "@ovelo/ui";
import { platformFeeCopy } from "../shared/platform-fee";
import { routes } from "../shared/routes";

/**
 * Ambassador program copy. Structure follows published blockchain programs
 * (tracks, duties, conduct, application steps, FAQ). Rewards, rosters, deadlines
 * and contact addresses appear only when Ovelo has published them.
 */
export const ambassadorCopy = {
  title: "Ambassadors",
  description:
    "The ambassador program is live on Discord. Content posting on X is the main rule. Tracks, resources, the $10,000 pool for every 2 months, and how to apply.",
  eyebrow: "Ovelo · community",
  heading: "Explain Ovelo where people already talk",
  introduction: [
    "Ovelo ambassadors help people understand self-custody stock trading on Solana. They show how a wallet signs a purchase, what a tokenized stock is, and where the product is restricted.",
    "The ambassador program is live on Discord. Content posting on X is the main rule. Ambassadors do not hold anyone’s keys, promise a return, or give investment advice.",
  ],
  highlights: [
    { label: "Main rule", value: "Post content on X" },
    { label: "Program", value: "Live on Discord" },
    { label: "Pool", value: "$10,000 every 2 months" },
  ],
  navLabel: "On this page",
  nav: [
    { id: "published", label: "Published" },
    { id: "who", label: "Who" },
    { id: "tracks", label: "Tracks" },
    { id: "work", label: "The work" },
    { id: "rules", label: "Rules" },
    { id: "resources", label: "Resources" },
    { id: "apply", label: "Apply" },
    { id: "questions", label: "Questions" },
  ],
  statusHeading: "What is published today",
  statusIntro:
    "These are the facts that exist today. Anything missing here is unpublished.",
  status: [
    {
      label: "Main rule",
      body: "Content posting on X is the main rule of the ambassador program.",
    },
    {
      label: "Program",
      body: "The ambassador program is live on Discord. A reply from the Ovelo team there is the only acceptance.",
    },
    {
      label: "Pool",
      body: "The ambassador program pool is $10,000 for every 2 months.",
    },
    {
      label: "Fees",
      body: `${platformFeeCopy.publishedAndOff} Creator fee share is off.`,
    },
    {
      label: "Token",
      body: `${OVELO_TOKEN.ticker} is live on pump.fun. The only official mint is ${OVELO_TOKEN.mint}. Holding the token is not a requirement.`,
    },
    {
      label: "Roster",
      body: "Ovelo has not published an ambassador roster, a cohort size, or a review time.",
    },
  ],
  whoHeading: "Who this is for",
  who: [
    {
      title: "Plain language",
      body: "People who can explain a wallet, a tokenized stock, and a basket in plain language.",
    },
    {
      title: "Community work",
      body: "Writers, teachers, and organizers who already post on X or help others get started, online or in a local group.",
    },
    {
      title: "Local rules",
      body: "Applicants who will follow the rules of the place they live and the restrictions of each asset issuer.",
    },
  ],
  tracksHeading: "Three ways to contribute",
  tracksIntro:
    "Content posting on X is the main rule. You can name more than one track when you write in Discord.",
  tracks: [
    {
      id: "education",
      title: "Education and content",
      points: [
        "Post explainers on X about wallets, tokenized stocks, baskets, and signed purchases.",
        "Say what Ovelo does and what it does not do.",
        "Link the page you are describing.",
        "Do not invent a price, a return, or a user count.",
      ],
    },
    {
      id: "community",
      title: "Community sessions",
      points: [
        "Host an online session or a local meetup that walks through research, a basket, and a wallet signature.",
        "Keep the session educational. Do not tell the room what to buy.",
        "Stay inside the law and the issuer rules of the place you are in.",
      ],
    },
    {
      id: "onboarding",
      title: "Onboarding help",
      points: [
        "Help someone use Get started: connect their own wallet, add SOL plus USDC, USDT, or more SOL, and review a first purchase.",
        "Point them at Connect wallet.",
        "Never ask for a seed phrase, a private key, or a transfer to you.",
      ],
    },
  ],
  dutiesHeading: "What an ambassador does",
  duties: [
    {
      title: "Post content on X",
      body: "Content posting on X is the main rule. Use published Ovelo pages and facts. Do not invent a price, a return, or a user count.",
    },
    {
      title: "Use published materials",
      body: "Use the published pages, the litepaper, and the brand kit. Do not add claims those materials do not make.",
    },
    {
      title: "Disclose the relationship",
      body: "Disclose the ambassador relationship on every public post, video, or session about Ovelo.",
    },
    {
      title: "Send community feedback",
      body: "Send product feedback from your community to Discord. Feedback is not a promise that a request will ship.",
    },
    {
      title: "Correct a public mistake",
      body: "Correct a mistake in public when you have stated something the product does not do.",
    },
  ],
  rulesHeading: "Rules",
  rulesIntro:
    "Content posting on X is the main rule. The other rules apply to every track, post, session, and message about Ovelo.",
  rules: [
    {
      title: "Post content on X",
      body: "Content posting on X is the main rule of the ambassador program. Post about Ovelo from the published pages, and disclose the ambassador relationship.",
    },
    {
      title: "No advice",
      body: "Nothing you publish is investment, tax, or legal advice. Ovelo does not give that advice either.",
    },
    {
      title: "Issuer exposure",
      body: "Tokenized stocks are issuer-defined exposure, not brokerage shares. Say that when you explain a purchase.",
    },
    {
      title: "Restricted places",
      body: "Do not promote a purchase where Ovelo, the asset issuer, or local law restricts it.",
    },
    {
      title: "Keys stay with the user",
      body: "Do not ask anyone for a seed phrase, private key, or password. Ovelo never holds user keys or funds.",
    },
    {
      title: "No referral offer",
      body: "Do not offer a referral code, rebate, airdrop, or fee share. None is published.",
    },
    {
      title: "No sample as a return",
      body: "Do not present a sample trade, a paper result, or a suggested basket as a recommendation or a return.",
    },
    {
      title: "Brand kit",
      body: "Use the brand kit for the name and marks. Do not imply that Ovelo endorses another product, exchange, or on-ramp.",
    },
    {
      title: "Status can end",
      body: "The team can decline an application or end ambassador status for a broken rule, a deceptive claim, or conduct that puts users at risk.",
    },
  ],
  provideHeading: "What Ovelo provides",
  provideIntro:
    "These are the materials that exist today. The ambassador program pool is $10,000 for every 2 months.",
  resources: [
    {
      label: "Get started",
      href: routes.getStarted,
      note: "Wallet connection, SOL for token accounts, a payment in USDC, USDT, or SOL, and a first purchase.",
    },
    {
      label: "Markets",
      href: routes.markets,
      note: "Listed tokenized stocks, with the source and time beside each price.",
    },
    {
      label: "Baskets",
      href: routes.baskets,
      note: "Themed baskets and the allocations the catalog publishes.",
    },
    {
      label: "Litepaper",
      href: "/litepaper.pdf",
      note: "The product description, risks, and current limits.",
    },
    {
      label: "Pitch deck",
      href: "/pitch-deck.pdf",
      note: "The same product facts in slide form.",
    },
    {
      label: "Brand kit",
      href: "/brand-kit.zip",
      note: "Name, marks, and usage notes for public material.",
    },
    {
      label: "Ovelo on X",
      href: OVELO_PUBLIC.x,
      note: "The published Ovelo account. Content posting on X is the main ambassador rule.",
    },
    {
      label: "Demo video",
      href: OVELO_PUBLIC.demo,
      note: "A recorded walkthrough of the product.",
    },
    {
      label: "Terms",
      href: routes.terms,
      note: "Eligibility, wallet responsibility, and risks.",
    },
  ],
  applyHeading: "How to apply",
  applyIntro:
    "The ambassador program is live on Discord. This page has no form and stores no answers.",
  applySteps: [
    {
      title: "Read the materials",
      body: "Read this page, the terms, and Get started.",
    },
    {
      title: "Open Discord",
      body: "Open the Ovelo Discord.",
    },
    {
      title: "Write the note",
      body: "Write who you are, your X account, the track you want, and what you want to do. Leave out seed phrases, private keys, and wallet recovery words.",
    },
    {
      title: "Wait for a reply",
      body: "Wait for a reply in Discord. Only a reply from the Ovelo team there counts as acceptance.",
    },
  ],
  applyWarning:
    "Leave out seed phrases, private keys, and wallet recovery words. Ovelo never asks for them.",
  discord: OVELO_PUBLIC.discord,
  telegram: OVELO_PUBLIC.telegram,
  faqHeading: "Questions",
  faqs: [
    {
      q: "What is the main rule?",
      a: "Content posting on X is the main rule of the ambassador program.",
    },
    {
      q: "Do I need to be a developer?",
      a: "No. The main work is posting content on X. You can also host a careful session or help someone connect their own wallet.",
    },
    {
      q: "Is there a program pool?",
      a: `Yes. The ambassador program pool is $10,000 for every 2 months. ${platformFeeCopy.publishedAndOff} Creator fee share is off.`,
    },
    {
      q: "Is this an affiliate program?",
      a: "No. Ovelo has not approved a referral code, a rebate, or an affiliate link.",
    },
    {
      q: "Can I apply from any country?",
      a: "You can send an application. You must still follow Ovelo’s location rules and each issuer’s restrictions, and you must not promote a purchase where trading is unavailable.",
    },
    {
      q: "Does this page collect my application?",
      a: "No. This page has no application form and stores no answers. Write in Discord. Discord handles the message under its own policies.",
    },
    {
      q: "How long does a review take?",
      a: "No review time is published. Watch Discord for a reply.",
    },
    {
      q: "Do I need to connect a wallet to apply?",
      a: "No. A wallet helps if you later walk someone through Get started. Never send a seed phrase or private key with an application.",
    },
  ],
} as const;
