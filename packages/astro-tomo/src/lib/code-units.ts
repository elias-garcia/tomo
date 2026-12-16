// Text in a fixed order, by UTF-16 code unit as `<` compares it, for what
// must sort the same in every language: entry dates ("2024", "2024-01") and
// saved addresses.
export function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
