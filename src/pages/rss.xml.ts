import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import {
  getFeedTitle,
  getPages,
  getPosts,
  getTopics,
  topicLabel,
} from "../lib/content.ts";
import { requireSite } from "../lib/navigation.ts";
import { routes } from "../lib/routes.ts";
import { site as settings } from "../site.config.ts";

export const GET: APIRoute = async ({ site }) => {
  const [title, page, posts] = await Promise.all([
    getFeedTitle(),
    getPages().then(({ writing }) => writing),
    getPosts(),
  ]);
  const siteUrl = requireSite(site, "the RSS feed");
  const topics = getTopics(posts);
  return rss({
    title,
    description: page.intro,
    site: siteUrl,
    trailingSlash: false,
    customData: `<language>${settings.locale}</language>`,
    items: posts.map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.date,
      categories: [topicLabel(topics, data.topic)],
      link: routes.post(id),
    })),
  });
};
