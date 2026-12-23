/*
 * HIDDEN: `_team` is a private folder, so Next does not serve /team. To restore: rename the
 * folder back to `team`, put `/team` back in SITEMAP_PATHS, and restore the Team footer links.
 */
import type { Metadata } from "next";
import { TeamPage } from "@/features/team/components/TeamPage";
import { teamCopy } from "@/features/team/content";
import { v1Metadata } from "@/features/shared/metadata";
import { routes } from "@/features/shared/routes";

// Rendered per request, like every v1 page: the strict CSP nonce is per request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = v1Metadata({
  title: teamCopy.title,
  description: teamCopy.description,
  path: routes.team,
});

export default function TeamRoute() {
  return <TeamPage />;
}
