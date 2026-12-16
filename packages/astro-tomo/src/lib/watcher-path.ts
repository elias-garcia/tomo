// The dev server's watcher hands its listeners forward-slash paths, on
// Windows too, so a path to compare with one gets the same separators.
export function watcherPath(
  path: string,
  windows = process.platform === "win32",
): string {
  return windows ? path.replaceAll("\\", "/") : path;
}
