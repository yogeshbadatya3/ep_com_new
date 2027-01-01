import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { MarketPulseCard } from "../../../../components/common/market-pulse-card";
import { categoryImageProps, categoryPageSize } from "../../../../lib/page-data/news-list.mjs";
import { resolveRoute, siteUrl } from "../../../../lib/routes";
import { EP_ORIGIN } from "../../../../lib/server-api-config";
import { fetchEpJson } from "../../../../lib/services/clients/ep-origin-client";
import { getLatestNews, getWordPressCategoryId, getWordPressPosts, WORDPRESS_EMBED_FIELDS, WORDPRESS_POST_LIST_FIELDS } from "../../../../lib/services/news";
import { createRouteMetadata } from "../../../route-metadata";
import { NewsLanding } from "../news-landing";
import { preloadNewsPhoto } from "../preload-news-photo";

export const revalidate = 0;

const newsShareImage = {
  url: `${siteUrl}/images/brand/og-image.webp`,
  alt: "EquityPandit news and market updates",
};

export async function generateMetadata({ params }) {
  const { category } = await params;
  const routeMetadata = createRouteMetadata(`/latest-news/${category}`);

  return {
    ...routeMetadata,
    openGraph: {
      ...routeMetadata.openGraph,
      images: [newsShareImage],
    },
    twitter: {
      ...routeMetadata.twitter,
      images: [newsShareImage.url],
    },
  };
}

export default async function NewsCategoryPage({ params }) {
  const { category } = await params;
  const route = resolveRoute(["latest-news", category]);
  const categoryId = route?.params?.category
    ? await getWordPressCategoryId(route.params.category, { revalidate })
    : null;
  if (!categoryId) {
    const post = await findNewsPost(category);
    if (post?.categorySlug) permanentRedirect(`/latest-news/${post.categorySlug}/${post.slug}`);
    notFound();
  }

  // The cards only need thumbnails and categories, not tags or full WP embeds.
  // Let the page heading and Market Pulse render while the feed is pending.
  const initialPosts = getLatestNews({
    categorySlug: route.params.category,
    perPage: categoryPageSize,
    homeCards: true,
    onHeroImage: (src) => preloadNewsPhoto(src, categoryImageProps),
  }).catch(() => []);

  return (
    <NewsLanding
      route={route}
      initialPosts={initialPosts}
      marketPulse={
        <Suspense fallback={<MarketPulseCard loading />}>
          <CategoryMarketPulse />
        </Suspense>
      }
    />
  );
}

async function findNewsPost(rawSlug) {
  const post = await findPostBySlugVariants(rawSlug);
  if (!post?.slug) return null;
  const category = post?._embedded?.["wp:term"]?.flat?.().find((term) => term?.taxonomy === "category")?.slug;
  return { slug: post.slug, categorySlug: category };
}

async function findPostBySlugVariants(rawSlug) {
  const raw = String(rawSlug ?? "");
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch {}
  let encoded = decoded;
  try { encoded = encodeURIComponent(decoded); } catch {}
  const candidates = [...new Set([raw, decoded, encoded, encoded.replace(/%[0-9A-F]{2}/g, (part) => part.toLowerCase())])];
  for (const slug of candidates) {
    const posts = await getWordPressPosts({
      slug,
      status: "publish",
      _embed: WORDPRESS_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS,
    }, { revalidate });
    if (Array.isArray(posts) && posts[0]?.slug) return posts[0];
  }
  return null;
}

async function CategoryMarketPulse() {
  const path = EP_ORIGIN.endsWith("/v1")
    ? "users/market-pulse"
    : "v1/users/market-pulse";
  const payload = await fetchEpJson(path, { timeoutMs: 5000 });
  const data = payload?.status && payload.data?.trend ? payload.data : null;
  return <MarketPulseCard data={data} />;
}
