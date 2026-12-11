import type { MetadataRoute } from "next";
import { pages } from "@/lib/pages";
import { site } from "@/lib/share";

// Every page, for search engines. Written once when the site's built
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...pages.map((page) => page.href)].map((path) => ({ url: site + path }));
}
