import { siteUrl } from "../lib/routes";
import { shouldIndexSite } from "../lib/seo-env";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function robots() {
  if (!shouldIndexSite) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/user/",
        "/*?*search=",
        "/*?*sectorCode=",
        "/*?*marketCapType=",
        "/*?*minMarketCap=",
        "/*?*maxMarketCap=",
        "/*?*minPrice=",
        "/*?*maxPrice=",
        "/*?*exchange=",
        "/*?*period=",
        "/*?*perPage=",
      ],
    },
    host: siteUrl,
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
