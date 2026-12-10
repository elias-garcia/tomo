// How far a finger goes, in CSS pixels, before its direction is known.
const lockAfter = 8;
// A tap moves no further, so a double-tap never starts a swipe or a drag.
// Two taps are a double-tap when the second comes this soon, in
// milliseconds, and this close to the first.
export const tapSlop = lockAfter;
export const doubleTapTime = 300;
export const doubleTapReach = 30;
// How far a swipe or a drag down must go to count.
export const swipeToMove = 50;
export const dragToClose = 80;
// A shorter gesture still counts if it's a flick: this fast, in pixels per
// millisecond, over at least this distance.
const flickSpeed = 0.11;
const flickDistance = 16;
// Past the first or last photo, dragging the viewer up, and pushing a zoomed
// photo past its edge, the photo follows less the further the finger goes.
export const edgeFriction = 120;
const upFriction = 60;
// The backdrop loses its full opacity over this distance of drag down,
// stopping at `faintest`.
const fadeDistance = 480;
const faintest = 0.4;

// Follows the finger at first, then less and less: however far it goes,
// never more than `friction`.
export function damp(distance: number, friction: number): number {
  return distance / (1 + Math.abs(distance) / friction);
}

// The distance the finger went for `damp` to give `damped`.
export function undamp(damped: number, friction: number): number {
  return damped / (1 - Math.abs(damped) / friction);
}

// Which way a gesture goes, once it has gone far enough to tell; undefined
// until then. The caller keeps the answer for the rest of the gesture, so a
// sideways swipe never moves the viewer down.
export function lockDirection(x: number, y: number): "x" | "y" | undefined {
  if (Math.max(Math.abs(x), Math.abs(y)) <= lockAfter) {
    return undefined;
  }
  return Math.abs(y) > Math.abs(x) ? "y" : "x";
}

// `elapsed` is in milliseconds.
export function isDeliberate(
  distance: number,
  elapsed: number,
  enough: number,
): boolean {
  return (
    Math.abs(distance) > enough ||
    (Math.abs(distance) > flickDistance &&
      Math.abs(distance) / Math.max(1, elapsed) > flickSpeed)
  );
}

export function followDrag(distance: number): number {
  return distance >= 0 ? distance : damp(distance, upFriction);
}

export function followSwipe(distance: number, pastTheEnd: boolean): number {
  return pastTheEnd ? damp(distance, edgeFriction) : distance;
}

export function backdropOpacity(distance: number): number {
  return Math.max(faintest, 1 - Math.max(0, distance) / fadeDistance);
}

// Whether a tap makes a double-tap with the one before it. Times are in
// milliseconds.
export function isDoubleTap(
  previous: { x: number; y: number; time: number } | undefined,
  tap: { x: number; y: number; time: number },
): boolean {
  return (
    previous !== undefined &&
    tap.time - previous.time < doubleTapTime &&
    Math.hypot(tap.x - previous.x, tap.y - previous.y) < doubleTapReach
  );
}

export function wrapIndex(index: number, length: number): number {
  return (index + length) % length;
}
