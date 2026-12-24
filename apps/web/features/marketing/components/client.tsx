"use client";

import NextImage from "next/image";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { PrivacyChoicesButton } from "../../shared/components/PrivacyChoicesButton";

/**
 * The landing page's own names for client components it shares with the app. Next.js merges the
 * client manifest of `/` into every page's, so a component that both render directly resolved to
 * the landing page's chunks: each app page then loaded the landing page's code and charts too.
 * Server components of the landing page import these, never the originals.
 */
export function LandingLink(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} />;
}

export function LandingImage(props: ComponentProps<typeof NextImage>) {
  return <NextImage {...props} />;
}

export function LandingPrivacyButton({ className }: { className?: string }) {
  return <PrivacyChoicesButton className={className} />;
}
