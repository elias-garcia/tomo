// Pinch zoom for the image viewer's photos, on touch screens. Two fingers
// zoom and pan; zoomed in, one finger pans and a flick glides; a double-tap
// zooms in or back out. On the full photo one finger is left to the viewer,
// which swipes between photos or drags itself closed. The zoom's numbers are
// in zoom.ts and the tap's in gestures.ts; the stylesheet animates a settling
// photo (`data-settling`), so with reduced motion it settles at once.

import { isDoubleTap, tapSlop } from "./gestures.ts";
import {
  contain,
  distance,
  flickVelocity,
  flickWindow,
  glide,
  isZoomedIn as zoomedIn,
  maxScale,
  midpoint,
  minScale,
  pinch,
  sameView,
  settle,
  toggleZoom,
  unzoomed,
  type Bounds,
  type Pinch,
  type Point,
  type Sample,
  type View,
} from "./zoom.ts";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

type Zoom = { view: () => View; reset: () => void; release: () => void };

const zooms = new Map<HTMLImageElement, Zoom>();

function transformOf(view: View): string {
  return `translate(${String(view.x)}px, ${String(view.y)}px) scale(${String(view.scale)})`;
}

function attach(image: HTMLImageElement): Zoom {
  let view = unzoomed;
  const fingers = new Map<number, Point>();
  // One gesture: from the first finger down to the last one up.
  let pinchStart: { view: View; from: Pinch } | undefined;
  // One finger moving the photo. `view` is where the finger alone puts it;
  // it's drawn held back at the edges.
  let pan: { view: View; last: Point; samples: Sample[] } | undefined;
  let start: Point | undefined;
  let tap = false;
  let pinched = false;
  // Where the fingers last were, in the frame: a settle centres on it.
  let focus: Point = { x: 0, y: 0 };
  let lastTap: { x: number; y: number; time: number } | undefined;

  // The photo's frame, where the unzoomed photo sits (its parent isn't
  // transformed by the zoom), and the area the zoomed photo is clipped to,
  // along each side: the nearest box that clips it, inside its border, where
  // the clipping happens. That's the frame itself in the desktop card, and
  // the space between the close button and the caption on a phone. Neither
  // changes during a gesture, so they're measured as it starts.
  const measure = () => {
    const parent = image.parentElement ?? image;
    const box = parent.getBoundingClientRect();
    const clipping = (overflow: "overflowX" | "overflowY") => {
      let element = parent;
      while (
        getComputedStyle(element)[overflow] === "visible" &&
        element.parentElement !== null
      ) {
        element = element.parentElement;
      }
      const outer = element.getBoundingClientRect();
      return {
        left: outer.left + element.clientLeft,
        top: outer.top + element.clientTop,
        width: element.clientWidth,
        height: element.clientHeight,
      };
    };
    const across = clipping("overflowX");
    const down = clipping("overflowY");
    const bounds: Bounds = {
      frame: { width: box.width, height: box.height },
      area: {
        x: across.left - box.left,
        y: down.top - box.top,
        width: across.width,
        height: down.height,
      },
    };
    return {
      local: (point: Point) => ({
        x: point.x - box.left,
        y: point.y - box.top,
      }),
      bounds,
    };
  };
  let measured: ReturnType<typeof measure> | undefined;
  const frame = () => {
    measured ??= measure();
    return measured;
  };

  const fingersPinch = (): Pinch | undefined => {
    const [a, b] = fingers.values();
    if (a === undefined || b === undefined) {
      return undefined;
    }
    return {
      midpoint: frame().local(midpoint(a, b)),
      distance: distance(a, b),
    };
  };

  // Animated only when it moves and motion is welcome: otherwise no
  // transition would run to clear the mark. Drawn at once, it also stops a
  // settle still running, which would otherwise carry on to the same place.
  const draw = (next: View, animate: boolean) => {
    const settling = animate && !reducedMotion.matches && !sameView(next, view);
    if (!settling) {
      for (const animation of image.getAnimations()) {
        animation.cancel();
      }
    }
    view = next;
    image.toggleAttribute("data-settling", settling);
    image.style.transform = transformOf(next);
  };

  // A touch during a settle takes a zoomed photo where it is on screen, not
  // where it was going. One springing back to its full size gets there at
  // once: the finger belongs to the viewer, which moves the photo whole.
  const holdStill = () => {
    if (!image.hasAttribute("data-settling")) {
      return;
    }
    const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
    const now = { scale: matrix.a, x: matrix.e, y: matrix.f };
    draw(zoomedIn(now) ? now : unzoomed, false);
  };

  const startPinch = () => {
    const from = fingersPinch();
    pinchStart = from === undefined ? undefined : { view, from };
    pan = undefined;
  };

  const startPan = (point: Point, time: number) => {
    pan = { view, last: point, samples: [{ point, time }] };
    pinchStart = undefined;
  };

  const abort = new AbortController();
  const { signal } = abort;

  image.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "touch") {
        return;
      }
      image.setPointerCapture(event.pointerId);
      holdStill();
      const point = { x: event.clientX, y: event.clientY };
      fingers.set(event.pointerId, point);
      if (fingers.size === 1) {
        measured = measure();
        start = point;
        tap = true;
        pinched = false;
        focus = frame().local(point);
        startPan(point, event.timeStamp);
      } else {
        tap = false;
        pinched = true;
        startPinch();
      }
    },
    { signal },
  );

  image.addEventListener(
    "pointermove",
    (event) => {
      if (!fingers.has(event.pointerId)) {
        return;
      }
      const point = { x: event.clientX, y: event.clientY };
      fingers.set(event.pointerId, point);
      if (start !== undefined && distance(point, start) > tapSlop) {
        tap = false;
      }
      if (fingers.size >= 2) {
        // Fingers that landed on one spot start the pinch once they part.
        if (pinchStart === undefined || pinchStart.from.distance <= 0) {
          startPinch();
        }
        const to = fingersPinch();
        if (pinchStart !== undefined && to !== undefined) {
          focus = to.midpoint;
          draw(pinch(pinchStart.view, pinchStart.from, to), false);
        }
        return;
      }
      // One finger moves the photo only when it's zoomed, or after a pinch;
      // otherwise it's the viewer's swipe or drag.
      if (pan === undefined || !(pinched || zoomedIn(view))) {
        return;
      }
      const samples = [...pan.samples, { point, time: event.timeStamp }];
      pan = {
        view: {
          ...pan.view,
          x: pan.view.x + point.x - pan.last.x,
          y: pan.view.y + point.y - pan.last.y,
        },
        last: point,
        samples: samples.filter(
          (sample) => event.timeStamp - sample.time <= 2 * flickWindow,
        ),
      };
      focus = frame().local(point);
      // Pinched smaller than the full photo, it follows the finger as it is,
      // and grows back on release.
      draw(
        zoomedIn(pan.view) ? contain(pan.view, frame().bounds, true) : pan.view,
        false,
      );
    },
    { signal },
  );

  // Every gesture ends once, when its last finger lifts. A finger leaving
  // earlier only hands the gesture on to the fingers still down.
  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) {
      return;
    }
    const [rest] = fingers.values();
    if (fingers.size >= 2) {
      startPinch();
      return;
    }
    if (rest !== undefined) {
      startPan(rest, event.timeStamp);
      return;
    }
    const { local, bounds } = frame();
    const point = { x: event.clientX, y: event.clientY };
    const ended = pan;
    pan = undefined;
    pinchStart = undefined;
    start = undefined;
    if (tap && event.type === "pointerup") {
      const thisTap = { ...point, time: event.timeStamp };
      if (isDoubleTap(lastTap, thisTap)) {
        lastTap = undefined;
        draw(toggleZoom(view, local(point), bounds), true);
        return;
      }
      lastTap = thisTap;
    } else {
      lastTap = undefined;
    }
    // Whatever happened, the photo comes to rest within its limits: after a
    // flick a little further on, otherwise where it was let go.
    const velocity =
      ended === undefined || tap || reducedMotion.matches
        ? undefined
        : flickVelocity(ended.samples, event.timeStamp);
    const withinScale =
      ended !== undefined &&
      ended.view.scale >= minScale &&
      ended.view.scale <= maxScale;
    draw(
      velocity !== undefined && withinScale && zoomedIn(ended.view)
        ? glide(ended.view, velocity, bounds)
        : settle(view, focus, bounds),
      true,
    );
  };

  const settled = () => {
    image.removeAttribute("data-settling");
  };

  image.addEventListener("pointerup", lift, { signal });
  image.addEventListener("pointercancel", lift, { signal });
  image.addEventListener("transitionend", settled, { signal });
  image.addEventListener("transitioncancel", settled, { signal });

  return {
    view: () => view,
    reset: () => {
      view = unzoomed;
      fingers.clear();
      pinchStart = undefined;
      pan = undefined;
      start = undefined;
      tap = false;
      pinched = false;
      lastTap = undefined;
      settled();
      image.style.removeProperty("transform");
    },
    release: () => {
      abort.abort();
    },
  };
}

export function zoomable(image: HTMLImageElement | undefined): void {
  if (image !== undefined && !zooms.has(image)) {
    zooms.set(image, attach(image));
  }
}

export function isZoomedIn(image: HTMLImageElement | undefined): boolean {
  const zoom = image === undefined ? undefined : zooms.get(image);
  return zoom !== undefined && zoomedIn(zoom.view());
}

// Still moving to where a gesture left it.
export function isSettling(image: HTMLImageElement | undefined): boolean {
  return image?.hasAttribute("data-settling") ?? false;
}

// The photo leaves the viewer: its zoom and listeners go with it.
export function forgetZoom(image: HTMLImageElement): void {
  const zoom = zooms.get(image);
  zoom?.reset();
  zoom?.release();
  zooms.delete(image);
}

export function resetZoom(image: HTMLImageElement | undefined): void {
  if (image !== undefined) {
    zooms.get(image)?.reset();
  }
}

export function clearZooms(): void {
  for (const image of zooms.keys()) {
    forgetZoom(image);
  }
}
