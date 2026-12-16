// An icon drawn from the logo: the logo fits a square of `markSide` of the
// icon's side, centred, and its `currentColor` is the icon's `color`. A dark
// mark follows the visitor's colour scheme.

export type IconColours = {
  mark: string;
  background?: string;
  darkMark?: string;
};

export type IconBox = { size: number; markSide: number; radius?: number };

export function iconSvg(
  logo: string,
  colours: IconColours,
  { size, markSide, radius = 0 }: IconBox,
): string {
  const side = String(size);
  const markLength = size * markSide;
  const offset = String((size - markLength) / 2);
  const scheme =
    colours.darkMark === undefined
      ? ""
      : `<style>@media (prefers-color-scheme: dark){:root{color:${colours.darkMark}}}</style>`;
  const background =
    colours.background === undefined
      ? ""
      : `<rect width="${side}" height="${side}" rx="${String(size * radius)}" fill="${colours.background}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" color="${colours.mark}">${scheme}${background}<svg x="${offset}" y="${offset}" width="${String(markLength)}" height="${String(markLength)}">${logo}</svg></svg>`;
}
