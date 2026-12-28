import {
  isIndexableRoute,
  resolveRoute,
  routeToSlug,
  siteUrl,
} from "../../../lib/routes";
import { shouldIndexSite } from "../../../lib/seo-env";

export const revalidate = 0;

const indexPaths = [
  "/indices",
  "/indices/nifty-50",
  "/indices/nifty-bank",
  "/indices/bse-sensex",
];

export default function sitemap() {
  if (!shouldIndexSite) return [];

  return indexPaths
    .map((path) => resolveRoute(routeToSlug(path)))
    .filter(isIndexableRoute)
    .map((route) => ({
      url: `${siteUrl}${route.canonicalPath}`,
      changeFrequency: route.dynamic ? "daily" : "weekly",
      priority: route.dynamic ? 0.75 : 0.85,
    }));
}
