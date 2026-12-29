import type { MetadataRoute } from "next"

import { absoluteUrl, isPreviewDeployment } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  // Preview builds stay out of search results, on any host (see isPreviewDeployment).
  if (isPreviewDeployment()) return { rules: { userAgent: "*", disallow: "/" } }
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absoluteUrl("/sitemap.xml") }
}
