import Link from "next/link";
import { Brand } from "@ovelo/ui";
import { routes } from "../shared/routes";

/** The Ovelo lockup (glyph and wordmark), linking home. */
export function AppBrand({ className }: { className?: string }) {
  return (
    <Brand className={className} href={routes.home} LinkComponent={Link} />
  );
}
