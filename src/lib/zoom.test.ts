import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contain,
  distance,
  doubleTapScale,
  flickVelocity,
  flickWindow,
  glide,
  isZoomedIn,
  maxScale,
  midpoint,
  minScale,
  pinch,
  rubberBand,
  settle,
  unRubberBand,
  toggleZoom,
  unzoomed,
  zoomAround,
  type View,
} from "./zoom.ts";

const frame = { width: 400, height: 225 };
// The desktop card: the photo is clipped to its frame.
const card = { frame, area: { x: 0, y: 0, ...frame } };
// A phone: the photo spreads past its frame into a taller area, the frame
// centred in it.
const phone = { frame, area: { x: 0, y: -150, width: 400, height: 525 } };

// Where a point of the photo is on screen, from the frame's corner.
function onScreen(view: View, point: { x: number; y: number }) {
  return { x: view.x + point.x * view.scale, y: view.y + point.y * view.scale };
}

function near(actual: number, expected: number) {
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    `${String(actual)} isn't ${String(expected)}`,
  );
}

test("spreading the fingers to twice their distance doubles the photo", () => {
  const view = pinch(
    unzoomed,
    { midpoint: { x: 200, y: 100 }, distance: 100 },
    { midpoint: { x: 200, y: 100 }, distance: 200 },
  );
  near(view.scale, 2);
});

test("the spot between the fingers stays under them", () => {
  // A corner of the photo, pinched open.
  const view = pinch(
    unzoomed,
    { midpoint: { x: 20, y: 10 }, distance: 50 },
    { midpoint: { x: 20, y: 10 }, distance: 150 },
  );
  const spot = onScreen(view, { x: 20, y: 10 });
  near(spot.x, 20);
  near(spot.y, 10);
});

test("moving both fingers pans while zooming", () => {
  const start = { scale: 2, x: -100, y: -50 };
  const view = pinch(
    start,
    { midpoint: { x: 200, y: 100 }, distance: 100 },
    { midpoint: { x: 230, y: 90 }, distance: 100 },
  );
  near(view.scale, 2);
  near(view.x, -70);
  near(view.y, -60);
});

test("past either limit the photo gives a little", () => {
  const out = pinch(
    unzoomed,
    { midpoint: { x: 0, y: 0 }, distance: 100 },
    { midpoint: { x: 0, y: 0 }, distance: 50 },
  );
  assert.ok(out.scale < minScale && out.scale > 0.8);
  const tight = pinch(
    { scale: maxScale, x: 0, y: 0 },
    { midpoint: { x: 0, y: 0 }, distance: 100 },
    { midpoint: { x: 0, y: 0 }, distance: 200 },
  );
  assert.ok(tight.scale > maxScale && tight.scale < 4.6);
});

test("however wide the pinch, the photo stays within about 0.8× and 4.6×", () => {
  const wide = pinch(
    unzoomed,
    { midpoint: { x: 0, y: 0 }, distance: 10 },
    { midpoint: { x: 0, y: 0 }, distance: 10_000 },
  );
  assert.ok(wide.scale > 4.5 && wide.scale < 4.6);
  const tight = pinch(
    unzoomed,
    { midpoint: { x: 0, y: 0 }, distance: 10_000 },
    { midpoint: { x: 0, y: 0 }, distance: 10 },
  );
  assert.ok(tight.scale > 0.8 && tight.scale < 0.81);
});

test("a pinch restarted past a limit carries on without a jump", () => {
  const at = { x: 200, y: 100 };
  const past = pinch(
    { scale: maxScale, x: 0, y: 0 },
    { midpoint: at, distance: 100 },
    { midpoint: at, distance: 125 },
  );
  // A finger lands: the same fingers' spread, now the start of a new pinch.
  const restarted = pinch(
    past,
    { midpoint: at, distance: 125 },
    { midpoint: at, distance: 125 },
  );
  near(restarted.scale, past.scale);
  near(restarted.x, past.x);
  // And spreading further goes on as one long pinch would have.
  const further = pinch(
    past,
    { midpoint: at, distance: 125 },
    { midpoint: at, distance: 150 },
  );
  const inOne = pinch(
    { scale: maxScale, x: 0, y: 0 },
    { midpoint: at, distance: 100 },
    { midpoint: at, distance: 150 },
  );
  near(further.scale, inOne.scale);
});

test("fingers that start on the same spot don't move the photo", () => {
  const start = { scale: 2, x: -10, y: -5 };
  const at = { x: 50, y: 50 };
  assert.deepEqual(
    pinch(start, { midpoint: at, distance: 0 }, { midpoint: at, distance: 40 }),
    start,
  );
});

test("rubber banding passes values inside the range through", () => {
  const reach = { below: 0.2, above: 0.6 };
  assert.equal(rubberBand(2, 1, 4, reach), 2);
});

test("rubber banding follows at first, then levels off", () => {
  const reach = { below: 0.25, above: 0.6 };
  // A small overshoot is followed almost fully.
  assert.ok(rubberBand(4.01, 1, 4, reach) > 4.0098);
  // A large one never reaches the limit's reach.
  assert.ok(rubberBand(100, 1, 4, reach) < 4.6);
  assert.ok(rubberBand(-100, 1, 4, reach) > 0.75);
});

test("undoing the rubber band gives back what it was given", () => {
  const reach = { below: 0.25, above: 0.6 };
  for (const value of [0.4, 0.9, 2, 4.3, 7]) {
    near(unRubberBand(rubberBand(value, 1, 4, reach), 1, 4, reach), value);
  }
});

test("released past the limits, the photo springs back around the fingers", () => {
  const over = { scale: 5, x: -800, y: -400 };
  const view = settle(over, { x: 200, y: 100 }, card);
  near(view.scale, maxScale);
  assert.deepEqual(
    settle({ scale: 0.7, x: 60, y: 30 }, { x: 0, y: 0 }, card),
    unzoomed,
  );
});

test("zoomed in, the photo can't show past its edges", () => {
  const view = contain({ scale: 2, x: 50, y: -1000 }, card, false);
  assert.deepEqual(view, { scale: 2, x: 0, y: -225 });
});

test("pushed against an edge, the photo resists, and levels off", () => {
  const view = contain({ scale: 2, x: 100, y: 0 }, card, true);
  assert.ok(view.x > 0 && view.x < 100);
  const far = contain({ scale: 2, x: 5000, y: 0 }, card, true);
  assert.ok(far.x < 120);
});

test("a double-tap zooms into the tapped spot, and another returns", () => {
  const tapped = { x: 100, y: 60 };
  const view = toggleZoom(unzoomed, tapped, card);
  near(view.scale, doubleTapScale);
  const spot = onScreen(view, tapped);
  near(spot.x, 100);
  near(spot.y, 60);
  assert.deepEqual(toggleZoom(view, tapped, card), unzoomed);
});

test("a double-tap in a corner keeps that corner and shows no edge", () => {
  const corner = { x: frame.width, y: frame.height };
  const view = toggleZoom(unzoomed, corner, card);
  const spot = onScreen(view, corner);
  near(spot.x, frame.width);
  near(spot.y, frame.height);
  assert.deepEqual(contain(view, card, false), view);
});

test("a flick glides on, but never past an edge", () => {
  const start = { scale: 2, x: -200, y: -100 };
  const view = glide(start, { x: 0.5, y: 0 }, card);
  assert.ok(view.x > start.x && view.x <= 0);
  near(glide(start, { x: 10, y: 0 }, card).x, 0);
});

test("the full photo isn't zoomed in", () => {
  assert.equal(isZoomedIn(unzoomed), false);
  assert.equal(isZoomedIn({ scale: 1.5, x: 0, y: 0 }), true);
});

test("zooming around a point keeps it in place", () => {
  const view = zoomAround({ scale: 2, x: -100, y: -40 }, 3, { x: 80, y: 50 });
  near(view.scale, 3);
  near(view.x, 80 - (80 + 100) * 1.5);
  near(view.y, 50 - (50 + 40) * 1.5);
});

test("the fingers' midpoint and distance", () => {
  assert.deepEqual(midpoint({ x: 0, y: 0 }, { x: 30, y: 40 }), {
    x: 15,
    y: 20,
  });
  assert.equal(distance({ x: 0, y: 0 }, { x: 30, y: 40 }), 50);
});

test("a flick's speed is the finger's over its last moves", () => {
  const samples = [
    { point: { x: 0, y: 0 }, time: 0 },
    { point: { x: 10, y: 0 }, time: 40 },
    { point: { x: 40, y: 20 }, time: 60 },
    { point: { x: 70, y: 40 }, time: 80 },
  ];
  const velocity = flickVelocity(samples, 85);
  // Only the moves within the window before lifting count.
  near(velocity?.x ?? 0, (70 - 10) / 40);
  near(velocity?.y ?? 0, 40 / 40);
});

test("a finger that stopped before lifting doesn't flick", () => {
  const samples = [
    { point: { x: 0, y: 0 }, time: 0 },
    { point: { x: 30, y: 0 }, time: 20 },
  ];
  assert.equal(flickVelocity(samples, 20 + flickWindow + 1), undefined);
});

test("a single move isn't a flick", () => {
  assert.equal(
    flickVelocity([{ point: { x: 5, y: 0 }, time: 10 }], 12),
    undefined,
  );
  assert.equal(flickVelocity([], 12), undefined);
});

test("on a phone, a zoomed photo shorter than its area stays centred in it", () => {
  // 2×: 450 tall in a 525 tall area, so no black strip above or below.
  const view = contain({ scale: 2, x: -200, y: 0 }, phone, false);
  near(view.y, -150 + (525 - 450) / 2);
  // Dragged up or down, it comes back to the centre.
  near(contain({ scale: 2, x: -200, y: -400 }, phone, false).y, view.y);
});

test("on a phone, a zoomed photo taller than its area keeps its edges at the area's", () => {
  // 4×: 900 tall in a 525 tall area.
  const top = contain({ scale: 4, x: 0, y: 500 }, phone, false);
  near(top.y, -150);
  const bottom = contain({ scale: 4, x: 0, y: -2000 }, phone, false);
  near(bottom.y + 225 * 4, -150 + 525);
  // Sideways the area is the frame's width: its edges stay at the frame's.
  near(contain({ scale: 4, x: 50, y: -150 }, phone, false).x, 0);
});

test("pushed past a centred side, the photo gives a little either way", () => {
  const centre = -150 + (525 - 450) / 2;
  const down = contain({ scale: 2, x: -200, y: centre + 100 }, phone, true);
  const up = contain({ scale: 2, x: -200, y: centre - 100 }, phone, true);
  assert.ok(down.y > centre && down.y < centre + 100);
  assert.ok(up.y < centre && up.y > centre - 100);
});
