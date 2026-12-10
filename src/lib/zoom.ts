// The image viewer's pinch zoom, as numbers: where the photo sits (`View`) for
// each step of a gesture. Points are in CSS pixels from the photo's frame's
// top-left corner; the photo is scaled from that corner, then moved.

export type View = { scale: number; x: number; y: number };
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
// The two fingers: the point between them and how far apart they are.
export type Pinch = { midpoint: Point; distance: number };

export const unzoomed: View = { scale: 1, x: 0, y: 0 };
export const minScale = 1;
export const maxScale = 4;
// A double-tap on the full photo zooms this far into the tapped spot.
export const doubleTapScale = 2.5;
// Past a limit, the photo follows this share of the finger: it gives a
// little, then springs back on release.
const scaleGive = 0.4;
const panGive = 0.35;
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

// Inside [low, high] as is; past either end, only `give` of the overshoot.
export function rubberBand(
  value: number,
  low: number,
  high: number,
  give: number,
): number {
  if (value < low) {
    return low - (low - value) * give;
  }
  if (value > high) {
    return high + (value - high) * give;
  }
  return value;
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
// at the same time. Past the limits it gives a little. Fingers that started
// on the same spot have no distance to compare: nothing moves.
export function pinch(start: View, from: Pinch, to: Pinch): View {
  if (from.distance <= 0) {
    return start;
  }
  const scale = rubberBand(
    (start.scale * to.distance) / from.distance,
    minScale,
    maxScale,
    scaleGive,
  );
  const ratio = scale / start.scale;
  return {
    scale,
    x: to.midpoint.x - (from.midpoint.x - start.x) * ratio,
    y: to.midpoint.y - (from.midpoint.y - start.y) * ratio,
  };
}

// The photo always covers its frame: zoomed in, it can't move far enough to
// show an edge. With `soft`, it can, a little, as the finger pushes past.
export function contain(view: View, frame: Size, soft: boolean): View {
  if (!isZoomedIn(view)) {
    return unzoomed;
  }
  const keep = (value: number, low: number) =>
    soft
      ? rubberBand(value, low, 0, panGive)
      : Math.min(0, Math.max(low, value));
  return {
    scale: view.scale,
    x: keep(view.x, frame.width * (1 - view.scale)),
    y: keep(view.y, frame.height * (1 - view.scale)),
  };
}

// Where a gesture comes to rest: back within the limits, around `point`.
export function settle(view: View, point: Point, frame: Size): View {
  const scale = Math.min(maxScale, Math.max(minScale, view.scale));
  return contain(zoomAround(view, scale, point), frame, false);
}

// A double-tap: into the tapped spot, or back to the full photo.
export function toggleZoom(view: View, point: Point, frame: Size): View {
  return isZoomedIn(view)
    ? unzoomed
    : contain(zoomAround(view, doubleTapScale, point), frame, false);
}

// After a flick, `velocity` in pixels per millisecond: on a little further,
// then within the frame.
export function glide(view: View, velocity: Point, frame: Size): View {
  return contain(
    {
      scale: view.scale,
      x: view.x + velocity.x * glideTime,
      y: view.y + velocity.y * glideTime,
    },
    frame,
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
