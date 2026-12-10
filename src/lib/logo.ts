// The logo mark, drawn by the Logo component, the favicon and the app icons.

export const logoBox = { width: 36.6, height: 36 } as const;

// Each shape is drawn in the mark's colour, at its own opacity.
export const logoShapes = [
  {
    d: "M2,4L7,4A2,2,0,0,1,9,6L9,34A2,2,0,0,1,7,36L2,36A2,2,0,0,1,0,34L0,6A2,2,0,0,1,2,4Z",
    opacity: 1,
  },
  {
    d: "M14,0L19,0A2,2,0,0,1,21,2L21,34A2,2,0,0,1,19,36L14,36A2,2,0,0,1,12,34L12,2A2,2,0,0,1,14,0Z",
    opacity: 0.55,
  },
  {
    d: "M30.65,3.44L34.59,4.14A2,2,0,0,1,36.21,6.46L31.35,34.03A2,2,0,0,1,29.03,35.65L25.09,34.96A2,2,0,0,1,23.47,32.64L28.33,5.07A2,2,0,0,1,30.65,3.44Z",
    opacity: 0.3,
  },
] as const;

function shapes(mark: string): string {
  return logoShapes
    .map(
      ({ d, opacity }) =>
        `<path class="mark" fill="${mark}" opacity="${String(opacity)}" d="${d}"/>`,
    )
    .join("");
}

// With a dark mark, it follows the visitor's colour scheme.
export function logoSvg(mark: string, darkMark?: string): string {
  const scheme =
    darkMark === undefined
      ? ""
      : `<style>@media (prefers-color-scheme: dark){.mark{fill:${darkMark}}}</style>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(logoBox.width)} ${String(logoBox.height)}">${scheme}${shapes(mark)}</svg>`;
}

// `markHeight` and `radius` are shares of the side.
export function iconSvg(
  colours: { mark: string; background: string },
  {
    size,
    markHeight,
    radius = 0,
  }: { size: number; markHeight: number; radius?: number },
): string {
  const height = size * markHeight;
  const scale = height / logoBox.height;
  const x = (size - logoBox.width * scale) / 2;
  const y = (size - height) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}" viewBox="0 0 ${String(size)} ${String(size)}"><rect width="${String(size)}" height="${String(size)}" rx="${String(size * radius)}" fill="${colours.background}"/><g transform="translate(${String(x)} ${String(y)}) scale(${String(scale)})">${shapes(colours.mark)}</g></svg>`;
}
