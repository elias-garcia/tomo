import type { AstroIntegration } from "astro";
import { routes } from "./routes.ts";

// The CV's print page, which the site doesn't publish: astro.config.ts adds
// it in `npm run dev`, and scripts/cv-pdf.ts while it prints the CV.
export function cvPrintRoute(
  when: (command: "dev" | "build" | "preview" | "sync") => boolean,
): AstroIntegration {
  return {
    name: "cv-print-route",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (when(command)) {
          injectRoute({
            pattern: routes.cvPrint,
            entrypoint: "./src/cv/print.astro",
          });
        }
      },
    },
  };
}
