import { registerHooks } from "node:module";

// The integration serves the theme's settings as a virtual module when Astro
// runs; the unit tests run without Astro, so they get the sample's settings.
const settingsModule = new URL("./sample-settings.ts", import.meta.url).href;

registerHooks({
  resolve: (specifier, context, nextResolve) =>
    specifier === "virtual:astro-tomo/settings"
      ? { url: settingsModule, shortCircuit: true }
      : nextResolve(specifier, context),
});
