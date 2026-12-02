// A click from Enter or Space has no pointer behind it, so it counts no
// clicks (`detail` 0).
export function isKeyboardClick(event: MouseEvent): boolean {
  return event.detail === 0;
}
