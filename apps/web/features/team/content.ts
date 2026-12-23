import { OVELO_PUBLIC } from "@ovelo/ui";

/**
 * Published team facts. Names, roles and locations appear only as given.
 */
export const teamCopy = {
  title: "Team",
  description:
    "Ovelo is built by Amaan Sayyad, CEO of Ovelo, with six contractors.",
  eyebrow: "Ovelo · team",
  heading: "Built by Amaan Sayyad",
  introduction:
    "Amaan Sayyad is CEO of Ovelo. Six contractors work with him from the USA, Europe, Nigeria, Turkey, and India.",
  highlights: [
    { label: "CEO", value: "Amaan Sayyad" },
    { label: "X", value: "@amaanbiz" },
    { label: "Contractors", value: "Six" },
  ],
  peopleHeading: "People",
  ceoLabel: "CEO",
  ceoName: "Amaan Sayyad",
  ceoDetail: "CEO of Ovelo",
  xHandle: "@amaanbiz",
  xHref: OVELO_PUBLIC.founderX,
  productXHandle: "@ovelofun",
  productXHref: OVELO_PUBLIC.x,
  contractorsHeading: "Contractors",
  contractorsTitle: "Six contractors",
  contractors: "Based in the USA, Europe, Nigeria, Turkey, and India.",
} as const;
