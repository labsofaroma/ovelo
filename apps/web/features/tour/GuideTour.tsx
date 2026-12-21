"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@ovelo/ui";
import { fetchSearch } from "../search/client";
import { tourCopy as copy } from "./copy";
import {
  placeCard,
  scrollDelta,
  spotlight,
  type Box,
  type Size,
} from "./layout";
import { tourSteps, type TourStep } from "./steps";

const HEADER = 64;
/** A page may still grow after its target appears (islands, images): keep it in place this long. */
const SETTLE_MS = 1_200;
/** The tour opens after this at the latest, with or without the stock steps. */
const LOOKUP_MS = 1_500;

/** A well-known listing if it can be bought today, else the most traded one, else none. */
async function exampleStock(): Promise<string | null> {
  const signal = AbortSignal.timeout(LOOKUP_MS);
  try {
    for (const query of ["NVDA", ""]) {
      const { hits } = await fetchSearch(query, signal);
      const hit = hits.find((item) => item.notice === null);
      if (hit) return hit.href;
    }
  } catch {
    // Market data is unavailable: the tour leaves the stock steps out.
  }
  return null;
}

const sameBox = (a: Box | null, b: Box | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height);

/** The tour itself; mount it to start, unmount it to stop. */
export function GuideTour({ onClose }: { onClose: () => void }) {
  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let stopped = false;
    void exampleStock().then((path) => {
      if (!stopped) setSteps(tourSteps(path));
    });
    return () => {
      stopped = true;
    };
  }, []);
  if (!steps) return null;
  return (
    <TourDialog
      steps={steps}
      index={index}
      onIndex={setIndex}
      onClose={onClose}
    />
  );
}

/**
 * A native modal <dialog> over the whole screen: the browser makes the page behind it inert,
 * keeps focus inside and closes it on Escape. The page scrolls and navigates underneath.
 */
function TourDialog({
  steps,
  index,
  onIndex,
  onClose,
}: {
  steps: TourStep[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const path = usePathname();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<Box | null>(null);
  const [card, setCard] = useState({ top: 0, left: 0 });
  const step = steps[index]!;
  const last = index === steps.length - 1;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  // Only a step change navigates, so the browser's Back button is never fought.
  useEffect(() => {
    if (window.location.pathname !== step.path) router.push(step.path);
  }, [router, step.path]);

  // Each step is announced: focus moves to the card, which is named by its title.
  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, [step.id]);

  // Follow the target every frame: pages load, islands hydrate and phones resize.
  const onPage = path === step.path;
  useEffect(() => {
    let frame = 0;
    let foundAt: number | null = null;
    const follow = (now: number) => {
      frame = requestAnimationFrame(follow);
      const viewport: Size = {
        width: document.documentElement.clientWidth,
        height: window.innerHeight,
      };
      const element =
        onPage && step.target ? document.querySelector(step.target) : null;
      let next: Box | null = null;
      if (element) {
        const rect = element.getBoundingClientRect();
        foundAt ??= now;
        // The sticky header is always on screen: scrolling cannot move it.
        if (now - foundAt < SETTLE_MS && !element.closest("[data-app-header]"))
          window.scrollBy({
            top: scrollDelta(rect, viewport, HEADER),
            behavior: "instant",
          });
        next = spotlight(element.getBoundingClientRect(), viewport);
      }
      setLit((prev) => (sameBox(prev, next) ? prev : next));
      const box = cardRef.current;
      if (box) {
        const at = placeCard(
          next,
          { width: box.offsetWidth, height: box.offsetHeight },
          viewport,
        );
        setCard((prev) =>
          prev.top === at.top && prev.left === at.left ? prev : at,
        );
      }
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [onPage, step.target]);

  const move = (by: number) =>
    onIndex(Math.min(Math.max(index + by, 0), steps.length - 1));

  return (
    <dialog
      ref={dialogRef}
      data-ui="v2"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" && !last) move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      {lit ? (
        <div
          aria-hidden="true"
          data-tour-spotlight=""
          className="pointer-events-none absolute rounded-panel border border-border-strong shadow-[0_0_0_200vmax_var(--ovelo-scrim)]"
          style={lit}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-scrim" />
      )}
      <div
        ref={cardRef}
        role="group"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        tabIndex={-1}
        style={card}
        className="absolute flex w-[min(23rem,calc(100vw-1.5rem))] flex-col gap-4 rounded-panel border border-line bg-surface p-5 shadow-float outline-none edge-highlight"
      >
        <div className="flex flex-col gap-2">
          <p className="text-caption tabular-nums text-muted">
            {copy.progress(index + 1, steps.length)}
          </p>
          <h2
            id={`${id}-title`}
            className="pr-8 font-display text-title text-ink"
          >
            {step.title}
          </h2>
          <p id={`${id}-body`} className="text-small leading-body text-muted">
            {step.body}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          {index > 0 ? (
            <Button variant="secondary" onClick={() => move(-1)}>
              {copy.back}
            </Button>
          ) : null}
          <Button variant="solid" onClick={() => (last ? onClose() : move(1))}>
            {last ? copy.done : copy.next}
          </Button>
        </div>
        <button
          type="button"
          aria-label={copy.skip}
          onClick={onClose}
          className="absolute top-3 right-3 inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink focus-ring"
        >
          <X className="size-4.5" aria-hidden />
        </button>
      </div>
    </dialog>
  );
}
