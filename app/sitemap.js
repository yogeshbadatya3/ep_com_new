import {
  getAllKnownPaths,
  isIndexableRoute,
  resolveRoute,
  routeToSlug,
  siteUrl
} from "../lib/routes";
import { marketScanPages } from "../lib/market-scan-pages";
import { shouldIndexSite } from "../lib/seo-env";

export const revalidate = 0;

export default async function sitemap() {
  if (!shouldIndexSite) {
    return [];
  }

  const routeEntries = [
    ...getAllKnownPaths().filter(
      (path) => !path.startsWith("/weekly-outlook/"),
    ),
    // Screener pages built from lib/market-scan-pages.js (gap up, upper
    // circuit, top fundamental rating and so on)
    ...Object.keys(marketScanPages).map((slug) => `/screener/${slug}`)
  ]
    .map((path) => resolveRoute(routeToSlug(path)))
    .filter(isIndexableRoute)
    .map((route) => ({
      url: `${siteUrl}${route.canonicalPath}`,
      changeFrequency: route.dynamic ? "daily" : "weekly",
      priority: route.path === "/" ? 1 : route.dynamic ? 0.75 : 0.85
    }));

  const seen = new Set();

  return routeEntries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
