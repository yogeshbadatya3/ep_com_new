import "server-only";

import { fetchHomeNewsPosts, fetchWordPressJson } from "./clients/wordpress-client";

export const newsRevalidate = 0;
export const ipoNewsRevalidate = 0;
export const homeNewsRevalidate = 0;

const IPO_CATEGORY_SLUG = "ipo";

// NOTE: confirm these against your actual WP category slugs.
// These back the "Market News" and "Must Reads" sections on the home
// dashboard, which map to the /latest-news/must-markets and /latest-news/must-reads
// routes.
const MARKET_NEWS_CATEGORY_SLUG = "markets";
const MUST_READS_CATEGORY_SLUG = "must-reads";
export const WORDPRESS_EMBED_FIELDS = "author,wp:featuredmedia,wp:term";
// Lists only show the image and the category. Embedding the author too made
// the WordPress response about 1s slower, so lists leave it out.
export const NEWS_LIST_EMBED_FIELDS = "wp:featuredmedia,wp:term";
const IPO_LIST_EMBED_FIELDS = "wp:featuredmedia";
export const WORDPRESS_POST_LIST_FIELDS = "id,slug,title,excerpt,date,modified,link,_links,_embedded";
export const WORDPRESS_POST_CONTENT_FIELDS = [
  WORDPRESS_POST_LIST_FIELDS,
  "content.rendered",
  "yoast_head_json",
].join(",");

export async function getWordPressPosts(
  query = {},
  { revalidate = newsRevalidate, timeoutMs } = {},
) {
  const result = await getWordPressPostsPage(query, { revalidate, timeoutMs });
  return result.posts;
}

export async function getWordPressPostsPage(
  query = {},
  { revalidate = newsRevalidate, timeoutMs } = {},
) {
  const { data, response } = await fetchWordPressJson("posts", {
    params: query,
    revalidate,
    timeoutMs,
  });

  if (!Array.isArray(data)) {
    return { posts: [], total: 0, totalPages: 0 };
  }

  return {
    posts: data,
    total: Number(response?.headers?.get("X-WP-Total") ?? 0),
    totalPages: Number(response?.headers?.get("X-WP-TotalPages") ?? 0),
  };
}

export async function getWordPressCategoryId(
  slug,
  { revalidate = newsRevalidate, timeoutMs } = {},
) {
  const { data } = await fetchWordPressJson("categories", {
    params: { slug, _fields: "id" },
    revalidate,
    timeoutMs,
  });

  return Array.isArray(data) ? (data[0]?.id ?? null) : null;
}

export async function getIpoNews({ page = 1, perPage = 5 } = {}) {
  const categoryId = await getWordPressCategoryId(IPO_CATEGORY_SLUG, {
    revalidate: ipoNewsRevalidate,
  });

  if (!categoryId) {
    return { posts: [], hasMore: false, page };
  }

  const { posts, totalPages } = await getWordPressPostsPage(
    {
      categories: String(categoryId),
      page: String(page),
      per_page: String(perPage),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: IPO_LIST_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS,
    },
    { revalidate: ipoNewsRevalidate },
  );

  return {
    posts: posts.map((post) => normalizeIpoPost(post)),
    hasMore: page < totalPages,
    page,
  };
}

export async function getIpoPostBySlug(slug) {
  const categoryId = await getWordPressCategoryId(IPO_CATEGORY_SLUG, {
    revalidate: ipoNewsRevalidate,
  });

  if (!categoryId) {
    return null;
  }

  const posts = await getWordPressPosts(
    {
      categories: String(categoryId),
      slug,
      status: "publish",
      _embed: IPO_LIST_EMBED_FIELDS,
      _fields: WORDPRESS_POST_CONTENT_FIELDS,
    },
    { revalidate: ipoNewsRevalidate },
  );

  return posts[0] ? normalizeIpoPost(posts[0], true) : null;
}

export function normalizeIpoPost(post, includeContent = false) {
  return {
    id: post.id,
    slug: post.slug,
    title: stripHtml(post?.title?.rendered),
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    modified: post.modified,
    image: post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? "",
    link: `/ipo/${post.slug}`,
    externalLink: post.link,
    content: includeContent ? (post?.content?.rendered ?? "") : "",
    seo: normalizeYoastSeo(post?.yoast_head_json),
  };
}

// ---------------------------------------------------------------------
// Home dashboard news: "Market News" hero/list + "Must Reads" grid +
// "Latest News" (recently published, all categories)
// ---------------------------------------------------------------------

async function getPostsByCategorySlug(
  slug,
  { perPage = 20, revalidate = homeNewsRevalidate } = {},
) {
  const categoryId = await getWordPressCategoryId(slug, { revalidate });

  if (!categoryId) {
    return [];
  }

  const posts = await getWordPressPosts(
    {
      categories: String(categoryId),
      per_page: String(perPage),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: NEWS_LIST_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS,
    },
    { revalidate },
  );

  return posts.map((post) => normalizeNewsPost(post));
}

// Feeds the "Market News" section (2 hero cards + 6-item middle list)
export async function getMarketNews({ perPage = 8 } = {}) {
  return getPostsByCategorySlug(MARKET_NEWS_CATEGORY_SLUG, { perPage });
}

// Feeds the "Must Reads" section (3 featured + 4 list + 4 bottom grid = 11)
export async function getMustReadsNews({ perPage = 11 } = {}) {
  return getPostsByCategorySlug(MUST_READS_CATEGORY_SLUG, { perPage });
}

// Feeds the "Latest News" section on the home dashboard.
// - Without categorySlug → site-wide latest posts (All tab)
// - With categorySlug   → top posts of that WordPress category (India, World, etc.)
export async function getLatestNews({
  perPage = 10,
  page = 1,
  categorySlug = null,
  revalidate = homeNewsRevalidate,
  timeoutMs,
  homeCards = false,
  onHeroImage,
} = {}) {
  const query = {
    page: String(page),
    per_page: String(perPage),
    orderby: "date",
    order: "desc",
    status: "publish",
  };

  if (categorySlug) {
    const categoryId = await getWordPressCategoryId(categorySlug, {
      revalidate,
      timeoutMs,
    });
    if (!categoryId) {
      return [];
    }
    query.categories = String(categoryId);
  }

  const posts = homeCards
    ? await fetchHomeNewsPosts(query, timeoutMs, onHeroImage)
    : await getWordPressPosts(
        { ...query, _embed: NEWS_LIST_EMBED_FIELDS, _fields: WORDPRESS_POST_LIST_FIELDS },
        { revalidate, timeoutMs },
      );
  return posts.map((post) => normalizeNewsPost(post));
}

export async function getLatestNewsByCategories(
  categorySlugs,
  {
    perPage = 5,
    categoryLimits = {},
    revalidate = homeNewsRevalidate,
    timeoutMs,
  } = {},
) {
  const slugs = [...new Set(categorySlugs.filter(Boolean))];
  if (slugs.length === 0) return {};
  const startedAt = Date.now();

  const { data: categories } = await fetchWordPressJson("categories", {
    params: {
      slug: slugs,
      per_page: "100",
      _fields: "id,slug",
    },
    revalidate,
    timeoutMs,
  });
  const categoryIds = (Array.isArray(categories) ? categories : [])
    .filter((category) => slugs.includes(category.slug));
  const categoryIdsBySlug = new Map(
    categoryIds.map((category) => [category.slug, category.id]),
  );

  const entries = await Promise.all(
    slugs.map(async (slug) => {
      const categoryId = categoryIdsBySlug.get(slug);
      if (!categoryId) return [slug, []];
      const remainingTimeoutMs =
        timeoutMs === undefined
          ? undefined
          : Math.max(1, timeoutMs - (Date.now() - startedAt));

      const posts = await getWordPressPosts(
        {
          categories: String(categoryId),
          per_page: String(categoryLimits[slug] ?? perPage),
          orderby: "date",
          order: "desc",
          status: "publish",
          _embed: NEWS_LIST_EMBED_FIELDS,
          _fields: WORDPRESS_POST_LIST_FIELDS,
        },
        { revalidate, timeoutMs: remainingTimeoutMs },
      );
      return [slug, posts.map((post) => normalizeNewsPost(post))];
    }),
  );

  return Object.fromEntries(entries);
}

export function normalizeNewsPost(post) {
  // wp:term is an array of arrays (one sub-array per taxonomy) when _embed=1
  const terms = post?._embedded?.["wp:term"]?.flat?.() ?? [];
  const category = terms.find((term) => term?.taxonomy === "category");

  return {
    id: post.id,
    slug: post.slug,
    title: stripHtml(post?.title?.rendered),
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    image: post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? "",
    tag: category?.name ?? "",
    categorySlug: category?.slug ?? "",
    link: `/latest-news/${category?.slug || "markets"}/${post.slug}`,
    seo: normalizeYoastSeo(post?.yoast_head_json),
  };
}

export function normalizeYoastSeo(yoast) {
  if (!yoast || typeof yoast !== "object") return null;

  return {
    title: cleanSeoText(yoast.title),
    description: cleanSeoText(yoast.description),
    canonical: normalizeSeoUrl(yoast.canonical),
    robots: yoast.robots && typeof yoast.robots === "object"
      ? yoast.robots
      : null,
    schema: yoast.schema && typeof yoast.schema === "object"
      ? yoast.schema
      : null,
    openGraph: {
      title: cleanSeoText(yoast.og_title),
      description: cleanSeoText(yoast.og_description),
      url: normalizeSeoUrl(yoast.og_url),
      siteName: cleanSeoText(yoast.og_site_name),
      type: cleanSeoText(yoast.og_type),
      locale: cleanSeoText(yoast.og_locale),
      publishedTime: cleanSeoText(yoast.article_published_time),
      modifiedTime: cleanSeoText(yoast.article_modified_time),
      images: normalizeYoastImages(yoast.og_image),
    },
    twitter: {
      card: cleanSeoText(yoast.twitter_card),
      title: cleanSeoText(yoast.twitter_title),
      description: cleanSeoText(yoast.twitter_description),
      images: normalizeTwitterImages(yoast.twitter_image),
      misc: yoast.twitter_misc && typeof yoast.twitter_misc === "object"
        ? yoast.twitter_misc
        : null,
    },
  };
}

function normalizeYoastImages(images) {
  const values = Array.isArray(images) ? images : images ? [images] : [];

  return values
    .map((image) => {
      if (typeof image === "string") {
        const url = normalizeSeoUrl(image);
        return url ? { url } : null;
      }

      const url = normalizeSeoUrl(image?.url);
      if (!url) return null;

      return {
        url,
        width: toPositiveInteger(image?.width),
        height: toPositiveInteger(image?.height),
        type: cleanSeoText(image?.type),
      };
    })
    .filter(Boolean);
}

function normalizeTwitterImages(image) {
  if (Array.isArray(image)) {
    return image.map(normalizeSeoUrl).filter(Boolean);
  }

  const url = normalizeSeoUrl(image);
  return url ? [url] : [];
}

function cleanSeoText(value) {
  const text = stripHtml(value || "");
  return text || undefined;
}

function normalizeSeoUrl(value) {
  const text = cleanSeoText(value);
  return /^https?:\/\//i.test(text) || text?.startsWith("/") ? text : undefined;
}

function toPositiveInteger(value) {
  const number = Number.parseInt(value, 10);
  return Number.isInteger(number) && number > 0 ? number : undefined;
}

export function stripHtml(value = "") {
  return decodeEntities(
    String(value)
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim(),
  );
}

export function decodeEntities(value = "") {
  const named = {
    amp: "&",
    apos: "'",
    hellip: "...",
    ldquo: '"',
    lsquo: "'",
    quot: '"',
    rdquo: '"',
    rsquo: "'",
    nbsp: " ",
    ndash: "-",
    mdash: "-",
  };

  return String(value).replace(/&(#x?[\da-f]+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== "#") {
      return named[code.toLowerCase()] ?? entity;
    }

    const isHex = code[1]?.toLowerCase() === "x";
    const point = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
    return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
  });
}
