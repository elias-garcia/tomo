import type { AppIcon } from "./app-icons.ts";

export const routes = {
  home: "/",
  writing: "/writing",
  feed: "/rss.xml",
  cvPdf: "/cv.pdf",
  cvMarkdown: "/cv.md",
  cvPrint: "/cv/print",
  shareImage: "/share/site.png",
  avatar: "/avatar.jpg",
  sitemap: "/sitemap-index.xml",
  securityTxt: "/.well-known/security.txt",
  manifest: "/site.webmanifest",
  faviconSvg: "/favicon.svg",
  faviconIco: "/favicon.ico",
  post: (id: string) => `/writing/${id}`,
  postMarkdown: (id: string) => `/writing/${id}.md`,
  postShareImage: (id: string) => `/share/writing/${id}.png`,
  topic: (slug: string) => `/writing/topics/${slug}`,
  appIcon: (name: AppIcon["name"]) => `/${name}.png`,
} as const;
