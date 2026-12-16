import {
  getAllKnownPaths,
  isIndexableRoute,
  resolveRoute,
  routeToSlug,
  siteUrl
} from "../lib/routes";
import { marketScanPages } from "../lib/market-scan-pages";
import { getLatestNews } from "../lib/services/news";
import { shouldIndexSite } from "../lib/seo-env";

export const revalidate = 0;

// Index pages linked from the site footer and the home page
const indexSlugs = [
  "nifty-50",
  "nifty-bank",
  "bse-sensex"
];

// Latest news articles to list (100 is the most WordPress returns at once)
const NEWS_ARTICLE_LIMIT = 100;

export default async function sitemap() {
  if (!shouldIndexSite) {
    return [];
  }

  const routeEntries = [
    ...getAllKnownPaths(),
    // Screener pages built from lib/market-scan-pages.js (gap up, upper
    // circuit, top fundamental rating and so on)
    ...Object.keys(marketScanPages).map((slug) => `/screener/${slug}`),
    ...indexSlugs.map((slug) => `/indices/${slug}`)
  ]
    .map((path) => resolveRoute(routeToSlug(path)))
    .filter(isIndexableRoute)
    .map((route) => ({
      url: `${siteUrl}${route.canonicalPath}`,
      lastModified: new Date(),
      changeFrequency: route.dynamic ? "daily" : "weekly",
      priority: route.path === "/" ? 1 : route.dynamic ? 0.75 : 0.85
    }));

  const newsEntries = await getNewsArticleEntries();
  const seen = new Set();

  return [...routeEntries, ...newsEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}

// Article URLs match the article page's canonical: /news/<category>/<slug>.
// If WordPress does not answer, the sitemap is sent without them.
async function getNewsArticleEntries() {
  try {
    const posts = await getLatestNews({
      perPage: NEWS_ARTICLE_LIMIT,
      timeoutMs: 8000
    });

    return posts
      .filter((post) => post?.slug && post?.categorySlug)
      .map((post) => ({
        url: `${siteUrl}/news/${post.categorySlug}/${post.slug}`,
        lastModified: post.date ? new Date(post.date) : new Date(),
        changeFrequency: "weekly",
        priority: 0.7
      }));
  } catch {
    return [];
  }
}
