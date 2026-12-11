import type { MetadataRoute } from "next";
import { site } from "@/lib/share";

// Search engines may look at everything, and the sitemap says what's here
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site}/sitemap.xml`,
  };
}
