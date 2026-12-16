import { isIndexableRoute, resolveRoute, routeToSlug, siteUrl } from "../lib/routes";
import { getRobots } from "../lib/seo-env";
import { getSeoKeywords } from "../lib/seo-keywords";

export function createRouteMetadata(path) {
  const route = resolveRoute(routeToSlug(path));

  if (!route) {
    return {
      title: "Page Not Found",
      description: "The requested EquityPandit page could not be found.",
      keywords: getSeoKeywords(["page not found"]),
      robots: getRobots({ noIndex: true }),
    };
  }

  const keywords = getSeoKeywords(route.keywords, [
    route.title,
    route.group,
    "EquityPandit"
  ]);
  // metaTitle (copied from the live site) is the full <title>, so it skips the
  // layout's "%s | EquityPandit" template
  const fullTitle = route.metaTitle || `${route.title} | EquityPandit`;
  const description = route.metaDescription || route.description;

  return {
    title: route.metaTitle ? { absolute: route.metaTitle } : route.title,
    description,
    keywords,
    alternates: {
      canonical: route.canonicalPath
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${siteUrl}${route.canonicalPath}`,
      siteName: "EquityPandit",
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description
    },
    robots: getRobots({
      noIndex: !isIndexableRoute(route)
    })
  };
}
