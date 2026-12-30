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
      robots: getRobots(),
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
  const description = normalizeDescription(
    route.metaDescription || route.description,
  );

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
      type: "website",
      images: [{
        url: `${siteUrl}/images/brand/favicon-192x192.png`,
        width: 192,
        height: 192,
        alt: "EquityPandit - Stock Market Updates",
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [`${siteUrl}/images/brand/favicon-192x192.png`],
    },
    robots: getRobots({
      noIndex: !isIndexableRoute(route)
    })
  };
}

function normalizeDescription(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).trimEnd()}...`;
}
