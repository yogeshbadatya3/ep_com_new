import { siteUrl } from "../lib/routes";
import { shouldIndexSite } from "../lib/seo-env";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function robots() {
  if (shouldIndexSite) {
    return {
      rules: {
        userAgent: "*",
        disallow: "",
        allow: "/",
      },
      host: siteUrl,
      sitemap: [
        `${siteUrl}/sitemap.xml`,
        `${siteUrl}/latest-news/sitemap.xml`,
        `${siteUrl}/share-price/sitemap.xml`,
        `${siteUrl}/historical-data/sitemap.xml`,
        `${siteUrl}/weekly-outlook/sitemap.xml`,
        `${siteUrl}/ipo/sitemap.xml`,
        `${siteUrl}/indices/sitemap.xml`,
      ],
    };
  }

  return {
    rules: {
      userAgent: "*",
      disallow: "",
      allow: "/"
    },
    host: siteUrl,
    sitemap: [
      `${siteUrl}/sitemap.xml`,
      `${siteUrl}/latest-news/sitemap.xml`,
      `${siteUrl}/share-price/sitemap.xml`,
      `${siteUrl}/historical-data/sitemap.xml`,
      `${siteUrl}/weekly-outlook/sitemap.xml`,
      `${siteUrl}/ipo/sitemap.xml`,
      `${siteUrl}/indices/sitemap.xml`,
    ],
  };
}
