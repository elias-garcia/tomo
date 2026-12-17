import { existsSync } from "node:fs";

type Context = {
  config: { root: URL };
  store: { clear: () => void };
};

type ContextLoader<LoaderContext extends Context> = {
  name: string;
  load: (context: LoaderContext) => Promise<void>;
};

// The loader's entries when its path, from the site's root, exists; none
// otherwise, without the warning Astro's loaders give for a missing path.
export const ifPresent = <LoaderContext extends Context>(
  path: string,
  loader: ContextLoader<LoaderContext>,
): ContextLoader<LoaderContext> => ({
  name: loader.name,
  load: async (context) => {
    if (!existsSync(new URL(path, context.config.root))) {
      context.store.clear();
      return;
    }
    await loader.load(context);
  },
});
