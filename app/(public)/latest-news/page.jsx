import { createRouteMetadata } from "../../route-metadata";
import { resolveRoute, routeToSlug, siteUrl, titleFromSlug } from "../../../lib/routes";
import { NewsLanding } from "./news-landing";
import { notFound } from "next/navigation";
import { fetchHomeNewsPosts } from "../../../lib/services/clients/wordpress-client";
import { preloadNewsPhoto } from "./preload-news-photo";
import { createHomeNewsLoader } from "../../../lib/page-data/home-news.mjs";

const routeMetadata = createRouteMetadata("/latest-news");
const newsShareImage = {
  url: `${siteUrl}/images/brand/og-image.webp`,
  alt: "EquityPandit Indian stock market news",
};

export const metadata = {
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
export const revalidate = 0;

const PER_PAGE = 5;

// Share only an in-flight request for the public first page.
const loadNews = createHomeNewsLoader(getInitialNewsPosts);

export default function NewsPage() {
  const route = resolveRoute(routeToSlug("/latest-news"));

  if (!route) {
    notFound();
  }

  const initialPosts = loadNews(preloadNewsPhoto);
  const pageRoute = { ...route, dynamic: false };
  const title = pageRoute.params?.category
    ? `${titleFromSlug(pageRoute.params.category)} News`
    : "Indian Stock Market News";
  const canonicalUrl = `${siteUrl}${metadata.alternates.canonical}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#webpage`,
    name: metadata.openGraph.title,
    description: metadata.description,
    url: canonicalUrl,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#organization` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: title, item: canonicalUrl }
      ]
    }
  };

  return (
    <main id="main-content" className="news-page news-index">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <NewsLanding route={pageRoute} pageWrapper={false} initialPosts={initialPosts} />
    </main>
  );
}

async function getInitialNewsPosts(onHeroImage) {
  try {
    const posts = await fetchHomeNewsPosts({
      page: "1",
      per_page: String(PER_PAGE),
      orderby: "date",
      order: "desc",
      status: "publish",
    }, 8000, onHeroImage);
    return Array.isArray(posts) ? posts.map(normalizePost) : [];
  } catch {
    return [];
  }
}

function normalizePost(post) {
  const terms = post?._embedded?.["wp:term"]?.flat() ?? [];

  return {
    id: post.id,
    slug: post.slug,
    title: stripHtml(post?.title?.rendered),
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    image: getNewsImage(post?._embedded?.["wp:featuredmedia"]?.[0]),
    categories: terms
      .filter((term) => term?.taxonomy === "category")
      .map((term) => ({ id: term.id, name: term.name, slug: term.slug }))
  };
}

function getNewsImage(media) {
  return (
    media?.source_url ??
    media?.media_details?.sizes?.large?.source_url ??
    media?.media_details?.sizes?.medium_large?.source_url ??
    ""
  );
}

function stripHtml(value = "") {
  return decodeEntities(String(value).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim());
}

function decodeEntities(value) {
  const named = { amp: "&", apos: "'", hellip: "…", ldquo: "“", lsquo: "‘", quot: '"', rdquo: "”", rsquo: "’", nbsp: " ", ndash: "–", mdash: "—" };
  return value.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== "#") return named[code.toLowerCase()] ?? entity;
    const isHex = code[1]?.toLowerCase() === "x";
    const point = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
    return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
  });
}
