"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CircleHelp } from "lucide-react";
import { tourCopy as copy } from "./copy";

// Loaded only when someone takes the tour.
const GuideTour = dynamic(
  () => import("./GuideTour").then((module) => module.GuideTour),
  { ssr: false },
);

/** The navbar's Guide button. `?guide=1` (the landing page's Guide link) starts the tour too. */
export function GuideButton() {
  const [running, setRunning] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("guide")) return;
    // Taken out of the address, so a reload or a shared link does not start the tour again.
    url.searchParams.delete("guide");
    window.history.replaceState(window.history.state, "", url);
    setRunning(true);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-label={copy.buttonLabel}
        onClick={() => setRunning(true)}
        className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-line bg-raised-2 px-4 text-small font-medium text-ink transition-colors motion-base hover:border-border-strong focus-ring max-md:size-11 max-md:justify-center max-md:px-0"
      >
        <CircleHelp className="size-4 text-muted" aria-hidden />
        <span className="max-md:hidden">{copy.button}</span>
      </button>
      {running ? <GuideTour onClose={() => setRunning(false)} /> : null}
    </>
  );
}
