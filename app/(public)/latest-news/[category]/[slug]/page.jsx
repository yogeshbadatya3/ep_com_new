import { Suspense } from "react";
import {
  WORDPRESS_EMBED_FIELDS,
  WORDPRESS_POST_CONTENT_FIELDS,
  getWordPressPosts,
  normalizeYoastSeo,
} from "../../../../../lib/services/news";
import { notFound } from "next/navigation";
import { siteUrl, titleFromSlug } from "../../../../../lib/routes";
import { getRobots } from "../../../../../lib/seo-env";
import { getSeoKeywords } from "../../../../../lib/seo-keywords";
import { EP_ORIGIN } from "../../../../../lib/server-api-config";
import { fetchEpJson } from "../../../../../lib/services/clients/ep-origin-client";
import { MarketPulseCard } from "../../../../../components/common/market-pulse-card";
import { NewsArticleStream } from "./news-article-stream";

export const revalidate = 0;

const defaultNewsImage = `${siteUrl}/images/brand/og-image.webp`;


export async function generateMetadata({ params }) {
  const { category, slug } = await params;
  const post = await getNewsPost(slug);

  if (!post) notFound();

  const canonicalCategory = post.categorySlug || category;
  // Always this site's article URL. Yoast's canonical and og:url point to the
  // WordPress URL (www.equitypandit.com/<slug>/), which would tell search
  // engines to index that page instead of this one. Title, description and
  // images still come from Yoast, the same as the live article.
  const canonical = `${siteUrl}/latest-news/${canonicalCategory}/${post.slug}`;
  const title = post.seo?.title || `${post.title} - EquityPandit`;
  const resolvedDescription = normalizeMetaDescription(
    post.seo?.description ||
      post.excerpt ||
      `Read the latest ${titleFromSlug(canonicalCategory)} news on EquityPandit.`,
  );
  const articleImages = resolveArticleImageUrls(post);
  const openGraphImages = post.seo?.openGraph?.images?.length
    ? post.seo.openGraph.images
        .map((image) => {
          const url = absoluteImageUrl(typeof image === "string" ? image : image.url);
          return url ? { ...image, url } : null;
        })
        .filter(Boolean)
    : articleImages.map((url) => ({ url }));
  const twitterImages = post.seo?.twitter?.images?.length
    ? post.seo.twitter.images.map(absoluteImageUrl).filter(Boolean)
    : articleImages;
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
    description: resolvedDescription,
    keywords: getSeoKeywords([
      post.title,
      `${titleFromSlug(canonicalCategory)} news`,
      "stock market news",
    ]),
    alternates: { canonical },
    openGraph: {
      title,
      description: resolvedDescription,
      url: canonical,
      siteName: post.seo?.openGraph?.siteName || "EquityPandit",
      type: post.seo?.openGraph?.type || "article",
      locale: post.seo?.openGraph?.locale || "en_IN",
      publishedTime: post.seo?.openGraph?.publishedTime || post.date,
      modifiedTime: post.seo?.openGraph?.modifiedTime || post.modified,
      images: openGraphImages,
    },
    twitter: {
      card: post.seo?.twitter?.card || "summary_large_image",
      title,
      description: resolvedDescription,
      images: twitterImages,
    },
    other: Object.fromEntries(twitterLabels),
    robots: getYoastAwareRobots(post.seo?.robots),
  };
}

export default async function NewsArticlePage({ params }) {
  const { category, slug } = await params;
  const post = await getNewsPost(slug);

  if (!post) notFound();

  const canonicalCategory = post.categorySlug || category;
  const categoryLabel = titleFromSlug(canonicalCategory);
  const articleDescription = normalizeMetaDescription(
    post.seo?.description ||
      post.excerpt ||
      `Read the latest ${categoryLabel} news on EquityPandit.`,
  );
  const articleImages = resolveArticleImageUrls(post);
  const imageAlt = post.imageAlt || post.imageCaption || post.title;
  // Same URL as the canonical in generateMetadata
  const canonical = `${siteUrl}/latest-news/${canonicalCategory}/${post.slug}`;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Latest News", href: "/latest-news" },
    { label: categoryLabel, href: `/latest-news/${canonicalCategory}` },
    { label: post.title, href: `/latest-news/${canonicalCategory}/${post.slug}` },
  ];
  // Our own NewsArticle, not Yoast's schema: Yoast's ids and URLs all point
  // to the WordPress site
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: articleDescription,
    datePublished: formatJsonLdDate(post.date),
    dateModified: formatJsonLdDate(post.modified || post.date),
    articleSection: categoryLabel,
    inLanguage: "en-IN",
    ...(post.content
      ? { articleBody: stripHtml(post.content).slice(0, 5000) }
      : {}),
    ...(articleImages.length
      ? {
          image: articleImages.map((url) => ({
            "@type": "ImageObject",
            url,
            caption: imageAlt,
          })),
        }
      : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    author: post.author
      ? {
          "@type": "Person",
          name: post.author,
          ...(post.authorUrl
            ? { url: absoluteImageUrl(post.authorUrl) }
            : {}),
        }
      : { "@type": "Organization", name: "EquityPandit Media", url: siteUrl },
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "EquityPandit Media",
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

function formatJsonLdDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? undefined
    : date.toISOString().replace(/\.\d{3}Z$/, "+00:00");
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
  const posts = await getWordPressPosts({
    slug,
    status: "publish",
    _embed: WORDPRESS_EMBED_FIELDS,
    _fields: WORDPRESS_POST_CONTENT_FIELDS,
  }, { revalidate });
  return Array.isArray(posts) && posts[0]
    ? normalizePost(posts[0], true)
    : null;
}

function stripHtml(value = "") {
  return decodeEntities(
    String(value)
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function normalizeMetaDescription(value) {
  const normalized = stripHtml(value);
  if (normalized.length <= 155) return normalized;
  return `${normalized.slice(0, 152).trimEnd()}...`;
}

function absoluteImageUrl(value) {
  if (!value) return undefined;
  try {
    return new URL(value, siteUrl).href;
  } catch {
    return undefined;
  }
}

function resolveArticleImageUrls(post) {
  const seoImages = post.seo?.openGraph?.images ?? [];
  const imageValues = seoImages.length
    ? seoImages.map((image) => typeof image === "string" ? image : image.url)
    : [post.image || defaultNewsImage];

  return imageValues.map(absoluteImageUrl).filter(Boolean);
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
    imageAlt: stripHtml(post?._embedded?.["wp:featuredmedia"]?.[0]?.alt_text),
    author: post?._embedded?.author?.[0]?.name ?? post?.author_name ?? "",
    authorUrl:
      post?._embedded?.author?.[0]?.link ??
      post?._embedded?.author?.[0]?.url ??
      post?.author_url ??
      "",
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

function decodeEntities(value) {
  return value
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#038;/g, "&")
    .replace(/&amp;/g, "&");
}
