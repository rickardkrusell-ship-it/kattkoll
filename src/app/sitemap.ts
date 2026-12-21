import type { MetadataRoute } from "next";
import { articles } from "../config/articles";
import { infoSlugs, site } from "../config/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...articles.map((a) => a.slug), ...infoSlugs].map((slug) => ({
    url: new URL("/" + slug, site).href,
  }));
}
