// How far along its photos a strip is scrolled, from 0 at the first to 1 at
// the last. A strip that doesn't scroll is at the start.
export function stripProgress(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
): number {
  const range = scrollWidth - clientWidth;
  return range > 0 ? Math.min(Math.max(scrollLeft / range, 0), 1) : 0;
}
