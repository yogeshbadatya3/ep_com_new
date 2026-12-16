import { createRouteMetadata } from "../../route-metadata";
import { resolveRoute, routeToSlug, siteUrl, titleFromSlug } from "../../../lib/routes";
import { NewsLanding } from "./news-landing";
import { notFound } from "next/navigation";
import {
  getWordPressPosts,
} from "../../../lib/services/news";

export const metadata = createRouteMetadata("/news");
export const revalidate = 0;

const PER_PAGE = 5;

export default async function NewsPage() {
  const route = resolveRoute(routeToSlug("/news"));

  if (!route) {
    notFound();
  }

  const initialPosts = await getInitialNewsPosts();
  const pageRoute = { ...route, dynamic: false };
  const title = pageRoute.params?.category ? `${titleFromSlug(pageRoute.params.category)} News` : "Latest News";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pageRoute.metaTitle ?? pageRoute.title,
    description: pageRoute.metaDescription ?? pageRoute.description,
    url: `${siteUrl}${pageRoute.canonicalPath}`,
    isPartOf: { "@type": "WebSite", name: "EquityPandit", url: siteUrl },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: title, item: `${siteUrl}${pageRoute.canonicalPath}` }
      ]
    }
  };

  return (
    <main id="main-content" className="news-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <NewsLanding route={pageRoute} pageWrapper={false} initialPosts={initialPosts} />
    </main>
  );
}

async function getInitialNewsPosts() {
  try {
    const posts = await getWordPressPosts({
      page: "1",
      per_page: String(PER_PAGE),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: "wp:featuredmedia,wp:term",
      _fields: "id,slug,title,excerpt,date,_links,_embedded",
    }, { revalidate });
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
