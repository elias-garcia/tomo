// On Windows the dev server's watcher may hand its listeners a path with
// either separator, so both paths being compared go through this function.
export function watcherPath(
  path: string,
  windows = process.platform === "win32",
): string {
  return windows ? path.replaceAll("\\", "/") : path;
}
