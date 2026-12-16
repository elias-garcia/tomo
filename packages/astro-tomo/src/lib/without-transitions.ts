// Makes a change with the element's transitions off: its styles drop them
// while it carries data-instant, and the change is laid out before they come
// back, so none of them starts.
export function withoutTransitions(
  element: HTMLElement,
  change: () => void,
): void {
  element.dataset.instant = "";
  change();
  element.getBoundingClientRect();
  delete element.dataset.instant;
}
