// The image viewer's pinch zoom, as numbers: where the photo sits (`View`) for
// each step of a gesture. Points are in CSS pixels from the photo's frame's
// top-left corner; the photo is scaled from that corner, then moved.

import { damp, edgeFriction, undamp } from "./gestures.ts";

export type View = { scale: number; x: number; y: number };
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
// Where a zoomed photo may show: the frame's size, which the full photo
// fills, and the area it's clipped to, from the frame's corner. On a phone
// that area is taller than the frame, and the photo spreads into it.
export type Bounds = {
  frame: Size;
  area: { x: number; y: number; width: number; height: number };
};
// The two fingers: the point between them and how far apart they are.
export type Pinch = { midpoint: Point; distance: number };

export const unzoomed: View = { scale: 1, x: 0, y: 0 };
export const minScale = 1;
export const maxScale = 4;
// A double-tap on the full photo zooms this far into the tapped spot.
export const doubleTapScale = 2.5;
// Past a limit the photo gives a little, tapering off, and springs back on
// release: a pinch never passes about 4.6× or drops below 0.8× (a pinch
// can't shrink past nothing, so the give below takes all of the way to 0),
// and a zoomed photo dragged past an edge goes as far as a swipe past the
// last photo does.
const scaleOvershoot = { below: 0.25, above: 0.6 };
const panOvershoot = { below: edgeFriction, above: edgeFriction };
// A flick keeps the photo moving for as long as the finger's last speed
// would carry it in this many milliseconds.
const glideTime = 220;
// A flick's speed is the finger's over this long, in milliseconds, before it
// lifts; it must still have been moving this recently.
export const flickWindow = 50;

export type Sample = { point: Point; time: number };

export function isZoomedIn(view: View): boolean {
  return view.scale > minScale;
}

// Inside [low, high] as is; past either end, the overshoot tapers off and
// never goes `reach` or more past it.
export function rubberBand(
  value: number,
  low: number,
  high: number,
  reach: { below: number; above: number },
): number {
  if (value < low) {
    return low - damp(low - value, reach.below);
  }
  if (value > high) {
    return high + damp(value - high, reach.above);
  }
  return value;
}

// The value `rubberBand` was given for it to return `shown`.
export function unRubberBand(
  shown: number,
  low: number,
  high: number,
  reach: { below: number; above: number },
): number {
  if (shown < low) {
    return low - undamp(low - shown, reach.below);
  }
  if (shown > high) {
    return high + undamp(shown - high, reach.above);
  }
  return shown;
}

// Scaled to `scale`, with `point` staying where it is on screen.
export function zoomAround(view: View, scale: number, point: Point): View {
  const ratio = scale / view.scale;
  return {
    scale,
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
  };
}

// Proportional: twice the distance between the fingers, twice the size. The
// spot that was between the fingers stays between them, so moving both pans
// at the same time. Past the limits it gives a little. A pinch that starts
// past a limit (a finger lands mid-pinch) carries on from where the fingers
// had taken it, so the photo doesn't jump. Fingers that started on the same
// spot have no distance to compare: nothing moves.
export function pinch(start: View, from: Pinch, to: Pinch): View {
  if (from.distance <= 0) {
    return start;
  }
  const fingers = unRubberBand(start.scale, minScale, maxScale, scaleOvershoot);
  const scale = rubberBand(
    (fingers * to.distance) / from.distance,
    minScale,
    maxScale,
    scaleOvershoot,
  );
  const ratio = scale / start.scale;
  return {
    scale,
    x: to.midpoint.x - (from.midpoint.x - start.x) * ratio,
    y: to.midpoint.y - (from.midpoint.y - start.y) * ratio,
  };
}

// A zoomed photo never shows past its edges inside its area. Along a side
// where it's smaller than the area, it stays centred; where it's larger, its
// edges stay at the area's. With `soft`, it can go a little past, as the
// finger pushes.
export function contain(view: View, bounds: Bounds, soft: boolean): View {
  if (!isZoomedIn(view)) {
    return unzoomed;
  }
  const keep = (
    position: number,
    length: number,
    areaStart: number,
    areaLength: number,
  ) => {
    const shown = length * view.scale;
    const low =
      shown > areaLength
        ? areaStart + areaLength - shown
        : areaStart + (areaLength - shown) / 2;
    const high = shown > areaLength ? areaStart : low;
    return soft
      ? rubberBand(position, low, high, panOvershoot)
      : Math.min(high, Math.max(low, position));
  };
  const { frame, area } = bounds;
  return {
    scale: view.scale,
    x: keep(view.x, frame.width, area.x, area.width),
    y: keep(view.y, frame.height, area.y, area.height),
  };
}

// Where a gesture comes to rest: back within the limits, around `point`.
export function settle(view: View, point: Point, bounds: Bounds): View {
  const scale = Math.min(maxScale, Math.max(minScale, view.scale));
  return contain(zoomAround(view, scale, point), bounds, false);
}

// A double-tap: into the tapped spot, or back to the full photo.
export function toggleZoom(view: View, point: Point, bounds: Bounds): View {
  return isZoomedIn(view)
    ? unzoomed
    : contain(zoomAround(view, doubleTapScale, point), bounds, false);
}

// After a flick, `velocity` in pixels per millisecond: on a little further,
// then within its area.
export function glide(view: View, velocity: Point, bounds: Bounds): View {
  return contain(
    {
      scale: view.scale,
      x: view.x + velocity.x * glideTime,
      y: view.y + velocity.y * glideTime,
    },
    bounds,
    false,
  );
}

// The finger's speed over its last moves, in pixels per millisecond, as it
// lifts at `now`; none if it had stopped, or moved only once.
export function flickVelocity(
  samples: readonly Sample[],
  now: number,
): Point | undefined {
  const last = samples.at(-1);
  const first = samples.find((sample) => now - sample.time <= flickWindow);
  if (
    last === undefined ||
    first === undefined ||
    first === last ||
    now - last.time > flickWindow
  ) {
    return undefined;
  }
  const elapsed = last.time - first.time;
  return {
    x: (last.point.x - first.point.x) / elapsed,
    y: (last.point.y - first.point.y) / elapsed,
  };
}

export function sameView(a: View, b: View): boolean {
  return a.scale === b.scale && a.x === b.x && a.y === b.y;
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
