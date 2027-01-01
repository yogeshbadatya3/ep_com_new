import { siteUrl } from "./routes";
import {
  getLatestNews,
  getWordPressPostsPage,
  NEWS_LIST_EMBED_FIELDS,
  WORDPRESS_POST_LIST_FIELDS,
} from "./services/news";
import { shouldIndexSite } from "./seo-env";

const PAGE_SIZE = 100;
const MAX_PAGES = 500;
const PAGE_BATCH_SIZE = 4;

export async function getNewsSitemapEntries() {
  if (!shouldIndexSite) return [];

  try {
    const firstPage = await getNewsPostsPage(1);
    const totalPages = Math.min(
      Math.max(Number(firstPage.totalPages) || 1, 1),
      MAX_PAGES,
    );
    const posts = [...firstPage.posts];

    for (let start = 2; start <= totalPages; start += PAGE_BATCH_SIZE) {
      const pageNumbers = Array.from(
        { length: Math.min(PAGE_BATCH_SIZE, totalPages - start + 1) },
        (_, index) => start + index,
      );
      const batch = await Promise.all(
        pageNumbers.map(async (pageNumber) => {
          try {
            return await getNewsPostsPage(pageNumber);
          } catch {
            return getNewsPostsPage(pageNumber);
          }
        }),
      );
      posts.push(...batch.flatMap((page) => page.posts));
    }

    return normalizeNewsEntries(posts);
  } catch {
    try {
      const posts = await getLatestNews({ perPage: PAGE_SIZE, timeoutMs: 10000 });
      return normalizeNewsEntries(posts);
    } catch {
      return [];
    }
  }
}

function normalizeNewsEntries(posts) {
  const entries = new Map();
  const categories = new Set();
  for (const post of posts) {
    const slug = String(post?.slug || "").trim();
    const categorySlug = String(post?.categorySlug || "").trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(categorySlug)) continue;

    categories.add(categorySlug);

    const entry = {
      url: `${siteUrl}/latest-news/${categorySlug}/${encodeURIComponent(slug)}`,
      changeFrequency: "weekly",
      priority: 0.7,
    };
    const modified = post.modified || post.date;
    if (modified && Number.isFinite(new Date(modified).getTime())) {
      entry.lastModified = new Date(modified);
    }
    entries.set(entry.url, entry);
  }

  for (const categorySlug of categories) {
    const url = `${siteUrl}/latest-news/${categorySlug}`;
    entries.set(url, {
      url,
      changeFrequency: "daily",
      priority: 0.75,
    });
  }

  return [...entries.values()];
}

function getNewsPostsPage(page) {
  return getWordPressPostsPage(
    {
      page: String(page),
      per_page: String(PAGE_SIZE),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: NEWS_LIST_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS,
    },
    { timeoutMs: 10000 },
  );
}
