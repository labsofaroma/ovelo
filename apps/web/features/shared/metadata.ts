import type { Metadata } from "next";
import { OG_IMAGE } from "./og";

export interface V1MetadataInput {
  title: string;
  description: string;
  /** Path of the page, e.g. "/markets". Becomes the canonical URL (resolved on metadataBase). */
  path: string;
  noindex?: boolean;
}

/**
 * Per-page metadata for v1 routes. The root layout supplies `metadataBase` and the
 * "Ovelo | %s" title template. `openGraph` is replaced (not merged) per page, which drops the
 * prototype's missing PNG in favour of the generated /og.png (AUDIT L-2).
 */
export function v1Metadata({
  title,
  description,
  path,
  noindex = false,
}: V1MetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      siteName: "Ovelo",
      title: `Ovelo | ${title}`,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      site: "@ovelofun",
      creator: "@ovelofun",
      title: `Ovelo | ${title}`,
      description,
      images: [OG_IMAGE],
    },
  };
}
