// Light dismiss where a dialog's `closedby` isn't supported: a press and a
// release both outside the dialog close it. A click alone isn't enough: a
// text selection that starts inside and ends over the backdrop also clicks
// the dialog.
export function closeOnPressOutside(
  dialog: HTMLDialogElement,
  close: () => void,
): void {
  if ("closedBy" in HTMLDialogElement.prototype) {
    return;
  }
  const outside = (event: PointerEvent) => {
    const box = dialog.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (event) => {
    pressedOutside = outside(event);
  });
  dialog.addEventListener("pointerup", (event) => {
    if (pressedOutside && outside(event)) {
      close();
    }
  });
}
