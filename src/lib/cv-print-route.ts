import type { AstroIntegration } from "astro";
import { routes } from "./routes.ts";

// The CV's print page, which the site doesn't publish: astro.config.ts adds
// it in `npm run dev`, and scripts/cv-pdf.ts while it prints the CV.
type Command = Parameters<
  NonNullable<AstroIntegration["hooks"]["astro:config:setup"]>
>[0]["command"];

export function cvPrintRoute(
  when: (command: Command) => boolean,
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
