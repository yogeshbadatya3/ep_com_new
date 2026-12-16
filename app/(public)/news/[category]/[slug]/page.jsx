import { Suspense } from "react";
import {
  WORDPRESS_EMBED_FIELDS,
  WORDPRESS_POST_CONTENT_FIELDS,
  getWordPressPosts,
  normalizeYoastSeo,
} from "../../../../../lib/services/news";
import { siteUrl, titleFromSlug } from "../../../../../lib/routes";
import { getRobots } from "../../../../../lib/seo-env";
import { getSeoKeywords } from "../../../../../lib/seo-keywords";
import { EP_ORIGIN } from "../../../../../lib/server-api-config";
import { fetchEpJson } from "../../../../../lib/services/clients/ep-origin-client";
import { MarketPulseCard } from "../../../../../components/common/market-pulse-card";
import { NewsArticleStream } from "./news-article-stream";

export const revalidate = 0;


export async function generateMetadata({ params }) {
  const { category, slug } = await params;
  const post = await getNewsPost(slug);

  if (!post) {
    return {
      title: { absolute: "News Article Not Found - EquityPandit" },
      description: "The requested EquityPandit news article could not be found.",
      keywords: getSeoKeywords(["news article not found"]),
      // The page still answers 200 (with no article), so keep it out of
      // search
      robots: getRobots({ noIndex: true }),
    };
  }

  const canonicalCategory = post.categorySlug || category;
  // Always this site's article URL. Yoast's canonical and og:url point to the
  // WordPress URL (www.equitypandit.com/<slug>/), which would tell search
  // engines to index that page instead of this one. Title, description and
  // images still come from Yoast, the same as the live article.
  const canonical = `${siteUrl}/news/${canonicalCategory}/${post.slug}`;
  const title = post.seo?.title || `${post.title} - EquityPandit`;
  const description =
    post.seo?.description ||
    post.excerpt ||
    `Read the latest ${titleFromSlug(category)} news on EquityPandit.`;
  const openGraphImages = post.seo?.openGraph?.images?.length
    ? post.seo.openGraph.images
    : post.image
      ? [{ url: post.image }]
      : [];
  const twitterImages = post.seo?.twitter?.images?.length
    ? post.seo.twitter.images
    : post.image
      ? [post.image]
      : [];
  // Yoast's "Written by" and "Est. reading time" labels, as on the live
  // article (twitter:label1 / twitter:data1 and so on)
  const twitterLabels = Object.entries(post.seo?.twitter?.misc ?? {}).flatMap(
    ([label, value], index) => [
      [`twitter:label${index + 1}`, label],
      [`twitter:data${index + 1}`, String(value)],
    ],
  );

  return {
    title: { absolute: title },
    description,
    keywords: getSeoKeywords([
      post.title,
      `${titleFromSlug(category)} news`,
      post.slug,
      "stock market news",
    ]),
    alternates: { canonical },
    openGraph: {
      title: post.seo?.openGraph?.title || title,
      description: post.seo?.openGraph?.description || description,
      url: canonical,
      siteName: post.seo?.openGraph?.siteName || "EquityPandit",
      type: post.seo?.openGraph?.type || "article",
      locale: post.seo?.openGraph?.locale,
      publishedTime: post.seo?.openGraph?.publishedTime || post.date,
      modifiedTime: post.seo?.openGraph?.modifiedTime || post.modified,
      images: openGraphImages,
    },
    twitter: {
      card: post.seo?.twitter?.card || "summary_large_image",
      title: post.seo?.twitter?.title || title,
      description: post.seo?.twitter?.description || description,
      images: twitterImages,
    },
    other: Object.fromEntries(twitterLabels),
    robots: getYoastAwareRobots(post.seo?.robots),
  };
}

export default async function NewsArticlePage({ params }) {
  const { category, slug } = await params;
  const post = await getNewsPost(slug);

  if (!post) {
    return null;
  }

  const canonicalCategory = post.categorySlug || category;
  const categoryLabel = titleFromSlug(canonicalCategory);
  // Same URL as the canonical in generateMetadata
  const canonical = `${siteUrl}/news/${canonicalCategory}/${post.slug}`;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "News", href: "/news" },
    { label: `${categoryLabel} News`, href: `/news/${canonicalCategory}` },
    { label: post.title, href: `/news/${canonicalCategory}/${post.slug}` },
  ];
  // Our own NewsArticle, not Yoast's schema: Yoast's ids and URLs all point
  // to the WordPress site
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.seo?.description || post.excerpt,
    image: post.image ? [post.image] : undefined,
    datePublished: post.date,
    dateModified: post.modified || post.date,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    author: post.author
      ? { "@type": "Person", name: post.author }
      : { "@type": "Organization", name: "EquityPandit", url: siteUrl },
    publisher: {
      "@type": "Organization",
      name: "EquityPandit",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/brand/favicon-192x192.png`,
      },
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: `${siteUrl}${crumb.href === "/" ? "" : crumb.href}`,
      })),
    },
  };

  return (
    <main id="main-content" className="news-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      {post.image ? (
        <link rel="preload" as="image" href={post.image} fetchPriority="high" />
      ) : null}

      <NewsArticleStream
        category={category}
        initialPost={post}
        followingPosts={[]}
        marketPulse={
          <Suspense key="market-pulse" fallback={<MarketPulseCard loading />}>
            <ArticleMarketPulse />
          </Suspense>
        }
      />
    </main>
  );
}

async function ArticleMarketPulse() {
  const path = EP_ORIGIN.endsWith("/v1")
    ? "users/market-pulse"
    : "v1/users/market-pulse";
  const payload = await fetchEpJson(path, { timeoutMs: 5000 });
  const data = payload?.status && payload.data?.trend ? payload.data : null;

  return <MarketPulseCard data={data} />;
}

async function getNewsPost(slug) {
  try {
    const posts = await getWordPressPosts({
      slug,
      status: "publish",
      _embed: WORDPRESS_EMBED_FIELDS,
      _fields: WORDPRESS_POST_CONTENT_FIELDS,
    }, { revalidate });
    return Array.isArray(posts) && posts[0]
      ? normalizePost(posts[0], true)
      : null;
  } catch {
    return null;
  }
}

function normalizePost(post, includeContent = false) {
  const title = stripHtml(post?.title?.rendered);
  const terms = post?._embedded?.["wp:term"]?.flat() ?? [];
  const category = terms.find((term) => term?.taxonomy === "category");

  return {
    id: post.id,
    slug: post.slug,
    title,
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    modified: post.modified,
    image: post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? "",
    imageCaption: stripHtml(post?._embedded?.["wp:featuredmedia"]?.[0]?.caption?.rendered),
    author: post?._embedded?.author?.[0]?.name ?? post?.author_name ?? "",
    categoryId: category?.id ?? null,
    categorySlug: category?.slug ?? "",
    content: includeContent ? (post?.content?.rendered ?? "") : "",
    seo: normalizeYoastSeo(post?.yoast_head_json),
  };
}

function getYoastAwareRobots(robots) {
  const noIndex = robots?.index === "noindex";
  const noFollow = robots?.follow === "nofollow";
  const metadataRobots = getRobots({ noIndex });

  if (!noFollow) return metadataRobots;

  return {
    ...metadataRobots,
    follow: false,
    googleBot: {
      ...metadataRobots.googleBot,
      follow: false,
    },
  };
}

function stripHtml(value = "") {
  return decodeEntities(
    String(value)
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim(),
  );
}

function decodeEntities(value) {
  return value
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#038;/g, "&")
    .replace(/&amp;/g, "&");
}
