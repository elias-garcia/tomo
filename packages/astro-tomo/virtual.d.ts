// The modules the integration (index.ts) serves to the theme's own code.

declare module "virtual:astro-tomo/settings" {
  // The options, checked.
  export const settings: import("./src/lib/settings.ts").Settings;
}

declare module "virtual:astro-tomo/cv-pdf" {
  // Where the CV printed for this build or dev server is: none in the CV's
  // print build, or in `astro sync`.
  export const cvPdfPath: string | undefined;
}

declare module "virtual:astro-tomo/content-folders" {
  // The optional content folders the site has, as they were when Astro
  // started.
  export const contentFolders: readonly import("./src/lib/content-folders.ts").OptionalFolder[];
}
