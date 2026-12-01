// The image viewer's history entry: it adds one when it opens, so Back
// closes it, as Back does other full-screen overlays on a phone.

import { isRecord } from "./guards.ts";

function isViewerEntry(state: unknown): boolean {
  return isRecord(state) && state.viewer === true;
}

// The viewer calls `opened` and `closed` as it opens and closes.
export function backEntry(viewer: {
  isOpen: () => boolean;
  close: () => void;
}): { opened: () => void; closed: () => void } {
  let ownsCurrentEntry = false;
  let ownBackPending = false;

  addEventListener("popstate", () => {
    if (ownBackPending) {
      ownBackPending = false;
      // Reopened before the Back landed: now add its entry.
      if (viewer.isOpen()) {
        history.pushState({ viewer: true }, "");
        ownsCurrentEntry = true;
      }
    } else {
      // The visitor went Back (or forward): the entry is no longer ours.
      ownsCurrentEntry = false;
      if (viewer.isOpen()) {
        viewer.close();
      } else if (isViewerEntry(history.state)) {
        // Forward onto the entry of a viewer that's closed: step off it, or
        // the next Back would do nothing visible.
        ownBackPending = true;
        history.back();
      }
    }
  });

  // Loaded on the entry of a viewer that was open (a reload, or Back from
  // another page): the viewer is closed now, so step off it, as when going
  // forward onto one.
  if (isViewerEntry(history.state)) {
    ownBackPending = true;
    history.back();
  }

  return {
    // Reopened before the last close was handled, it keeps that entry; if
    // the last close's Back is still on its way, the new entry waits for it.
    opened: () => {
      if (!ownsCurrentEntry && !ownBackPending) {
        history.pushState({ viewer: true }, "");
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
  };
}
