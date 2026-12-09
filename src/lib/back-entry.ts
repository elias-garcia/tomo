// A full-screen overlay's history entry (the image viewer, search on a
// phone): it adds one when it opens, so Back closes it, as Back does other
// full-screen overlays on a phone. `name` tells each overlay's entry apart.

import { isRecord } from "./guards.ts";

export function backEntry(overlay: {
  name: string;
  isOpen: () => boolean;
  close: () => void;
}): {
  opened: () => void;
  closed: () => void;
  replaced: () => void;
  owned: () => boolean;
} {
  let ownsCurrentEntry = false;
  let ownBackPending = false;

  const state = { [overlay.name]: true };
  const isOwnEntry = (value: unknown) =>
    isRecord(value) && value[overlay.name] === true;

  addEventListener("popstate", () => {
    if (ownBackPending) {
      ownBackPending = false;
      // Reopened before the Back landed: now add its entry.
      if (overlay.isOpen()) {
        history.pushState(state, "");
        ownsCurrentEntry = true;
      }
    } else {
      // The visitor went Back (or forward): the entry is no longer ours.
      ownsCurrentEntry = false;
      if (overlay.isOpen()) {
        overlay.close();
      } else if (isOwnEntry(history.state)) {
        // Forward onto the entry of an overlay that's closed: step off it,
        // or the next Back would do nothing visible.
        ownBackPending = true;
        history.back();
      }
    }
  });

  // Loaded on the entry of an overlay that was open (a reload, or Back from
  // another page): the overlay is closed now, so step off it, as when going
  // forward onto one.
  if (isOwnEntry(history.state)) {
    ownBackPending = true;
    history.back();
  }

  return {
    // Reopened before the last close was handled, it keeps that entry; if
    // the last close's Back is still on its way, the new entry waits for it.
    opened: () => {
      if (!ownsCurrentEntry && !ownBackPending) {
        history.pushState(state, "");
        ownsCurrentEntry = true;
      }
    },
    // Closed some other way than Back: take back the history entry, so the
    // next Back leaves the page as expected.
    closed: () => {
      if (ownsCurrentEntry) {
        ownsCurrentEntry = false;
        ownBackPending = true;
        history.back();
      }
    },
    // A page took the entry's place (location.replace): it isn't ours to
    // take back any more.
    replaced: () => {
      ownsCurrentEntry = false;
    },
    owned: () => ownsCurrentEntry,
  };
}
