import {
  getAllKnownPaths,
  isIndexableRoute,
  resolveRoute,
  routeToSlug,
  newsCategories,
  siteUrl
} from "../lib/routes";
import { marketScanPages } from "../lib/market-scan-pages";
import {
  getLatestNews,
  getWordPressPostsPage,
  NEWS_LIST_EMBED_FIELDS,
  WORDPRESS_POST_LIST_FIELDS,
} from "../lib/services/news";
import { shouldIndexSite } from "../lib/seo-env";
import { getIpoCompanyName, getIpoListing, getIpoSlug } from "../lib/services/ipo";

export const revalidate = 0;

// Index pages linked from the site footer and the home page
const indexSlugs = [
  "nifty-50",
  "nifty-bank",
  "bse-sensex"
];

const NEWS_ARTICLE_PAGE_SIZE = 100;
// A single sitemap cannot contain more than 50,000 URLs. Leave room for the
// site's static routes in addition to these article URLs.
const NEWS_ARTICLE_MAX_PAGES = 490;
const NEWS_SITEMAP_CONCURRENCY = 4;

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
      changeFrequency: route.dynamic ? "daily" : "weekly",
      priority: route.path === "/" ? 1 : route.dynamic ? 0.75 : 0.85
    }));

  const [newsEntries, ipoEntries] = await Promise.all([
    getNewsArticleEntries(),
    getIpoEntries(),
  ]);
  const seen = new Set();

  return [...routeEntries, ...newsEntries, ...ipoEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}

async function getIpoEntries() {
  const results = await Promise.allSettled([
    getIpoListing("OpenIssues/-/-/200"),
    getIpoListing("forthcomingipo/-/-/200"),
    getIpoListing("ClosedIssues/-/-/250/-/-"),
  ]);
  const items = results.flatMap((result) =>
    result.status === "fulfilled" && Array.isArray(result.value)
      ? result.value
      : [],
  );

  return items
    .map((item) => getIpoCompanyName(item))
    .filter((companyName) => String(companyName).trim())
    .map((companyName) => getIpoSlug(companyName))
    .map((slug) => ({
      url: `${siteUrl}/ipo/${slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
}

// Article URLs match the article page's canonical: /news/<category>/<slug>.
// If WordPress does not answer, the sitemap is sent without them.
async function getNewsArticleEntries() {
  try {
    const firstPage = await getNewsPostsPage(1);
    const totalPages = Math.min(
      Math.max(firstPage.totalPages, 1),
      NEWS_ARTICLE_MAX_PAGES,
    );
    const posts = [...firstPage.posts];

    for (
      let batchStart = 2;
      batchStart <= totalPages;
      batchStart += NEWS_SITEMAP_CONCURRENCY
    ) {
      const batchPages = Array.from(
        { length: Math.min(NEWS_SITEMAP_CONCURRENCY, totalPages - batchStart + 1) },
        (_, index) => batchStart + index,
      );
      const results = await Promise.allSettled(
        batchPages.map((pageNumber) => getNewsPostsPage(pageNumber)),
      );
      let hadFailure = false;
      for (const result of results) {
        if (result.status === "fulfilled") posts.push(...result.value.posts);
        else hadFailure = true;
      }
      if (hadFailure) break;
    }

    return posts
      .filter(
        (post) =>
          post?.slug && newsCategories.includes(post?.categorySlug),
      )
      .map((post) => ({
        url: `${siteUrl}/news/${post.categorySlug}/${post.slug}`,
        ...(post.modified || post.date
          ? { lastModified: new Date(post.modified || post.date) }
          : {}),
        changeFrequency: "weekly",
        priority: 0.7
      }));
  } catch {
    // Keep recent articles available if one of the later pages fails.
    try {
      const posts = await getLatestNews({ perPage: NEWS_ARTICLE_PAGE_SIZE, timeoutMs: 8000 });
      return posts
        .filter((post) => post?.slug && post?.categorySlug)
        .map((post) => ({
          url: `${siteUrl}/news/${post.categorySlug}/${post.slug}`,
          ...(post.modified || post.date
            ? { lastModified: new Date(post.modified || post.date) }
            : {}),
          changeFrequency: "weekly",
          priority: 0.7,
        }));
    } catch {
      return [];
    }
  }
}

function getNewsPostsPage(page) {
  return getWordPressPostsPage(
    {
      page: String(page),
      per_page: String(NEWS_ARTICLE_PAGE_SIZE),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: NEWS_LIST_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS,
    },
    { timeoutMs: 8000 },
  );
}
