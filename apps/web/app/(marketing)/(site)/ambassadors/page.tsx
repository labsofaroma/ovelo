import type { Metadata } from "next";
import { AmbassadorPage } from "@/features/ambassadors/components/AmbassadorPage";
import { ambassadorCopy } from "@/features/ambassadors/content";
import { v1Metadata } from "@/features/shared/metadata";
import { routes } from "@/features/shared/routes";

// Rendered per request, like every v1 page: the strict CSP nonce is per request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = v1Metadata({
  title: ambassadorCopy.title,
  description: ambassadorCopy.description,
  path: routes.ambassadors,
});

export default function AmbassadorsRoute() {
  return <AmbassadorPage />;
}
