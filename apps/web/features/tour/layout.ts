/** Pure geometry of the tour: which part of the target to light up, and where the card goes. */
export type Box = { top: number; left: number; width: number; height: number };
export type Size = { width: number; height: number };

const PAD = 8;
const GAP = 12;
const EDGE = 12;
/** Tall targets are lit from their top, so the card always has room below. */
const MAX_LIT = 0.45;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** The lit box, padded and cut to the viewport; null when the target is off screen. */
export function spotlight(target: Box, viewport: Size): Box | null {
  const height = Math.min(target.height, viewport.height * MAX_LIT);
  const top = Math.max(target.top - PAD, 4);
  const left = Math.max(target.left - PAD, 4);
  const bottom = Math.min(target.top + height + PAD, viewport.height - 4);
  const right = Math.min(target.left + target.width + PAD, viewport.width - 4);
  if (bottom - top < 8 || right - left < 8) return null;
  return { top, left, width: right - left, height: bottom - top };
}

/** Below the lit box, else above, right or left of it, else at the bottom of the screen. */
export function placeCard(
  lit: Box | null,
  card: Size,
  viewport: Size,
): { top: number; left: number } {
  const maxTop = viewport.height - card.height - EDGE;
  const maxLeft = viewport.width - card.width - EDGE;
  if (!lit)
    return {
      top: clamp((viewport.height - card.height) / 2, EDGE, maxTop),
      left: clamp((viewport.width - card.width) / 2, EDGE, maxLeft),
    };
  const alongX = clamp(lit.left, EDGE, maxLeft);
  const alongY = clamp(lit.top, EDGE, maxTop);
  const below = lit.top + lit.height + GAP;
  if (below <= maxTop) return { top: below, left: alongX };
  const above = lit.top - GAP - card.height;
  if (above >= EDGE) return { top: above, left: alongX };
  const right = lit.left + lit.width + GAP;
  if (right <= maxLeft) return { top: alongY, left: right };
  const left = lit.left - GAP - card.width;
  if (left >= EDGE) return { top: alongY, left };
  return { top: Math.max(maxTop, EDGE), left: alongX };
}

/** How far to scroll so the target sits under the sticky header, or centred when it is short. */
export function scrollDelta(
  target: Box,
  viewport: Size,
  header: number,
): number {
  const room = viewport.height - header;
  const offset =
    target.height > room * 0.4
      ? header + 20
      : header + (room - target.height) / 3;
  return target.top - offset;
}
