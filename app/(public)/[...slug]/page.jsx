import { notFound, permanentRedirect } from "next/navigation";
import { RouteContent } from "../../../components/route-content";
import { getAllKnownPaths, newsCategories, normalizePath, resolveRoute, routeToSlug } from "../../../lib/routes";
import { createRouteMetadata } from "../../route-metadata";
import { getWordPressPosts, WORDPRESS_POST_LIST_FIELDS } from "../../../lib/services/news";

export const dynamicParams = true;
export const revalidate = 0;

export function generateStaticParams() {
  return getAllKnownPaths()
    .filter((path) => path !== "/")
    .filter((path) => !path.startsWith("/weekly-outlook/"))
    .filter((path) => !path.startsWith("/latest-news/"))
    .filter((path) => resolveRoute(routeToSlug(path))?.dynamic)
    .filter((path) => !path.startsWith("/screener/"))
    .map((path) => ({
      slug: routeToSlug(path)
    }));
}

export async function generateMetadata({
  params
}) {
  const { slug } = await params;
  const route = resolveRoute(slug);

  if (!route) {
    return createRouteMetadata(normalizePath(slug));
  }

  return createRouteMetadata(route.canonicalPath);
}

export default async function DynamicRoutePage({ params }) {
  const { slug } = await params;
  const route = resolveRoute(slug);

  if (!route) {
    if (Array.isArray(slug) && (slug.length === 1 || (slug.length === 2 && newsCategories.includes(slug[0])))) {
      const post = await findNewsPost(slug.at(-1));
      if (post?.categorySlug) permanentRedirect(`/latest-news/${post.categorySlug}/${post.slug}`);
    }
    notFound();
  }

  return <RouteContent route={route} />;
}

async function findNewsPost(rawSlug) {
  const raw = String(rawSlug ?? "");
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch {}
  let encoded = decoded;
  try { encoded = encodeURIComponent(decoded); } catch {}
  const candidates = [...new Set([raw, decoded, encoded, encoded.replace(/%[0-9A-F]{2}/g, (part) => part.toLowerCase())])];
  let post = null;
  for (const slug of candidates) {
    const posts = await getWordPressPosts({
      slug,
      status: "publish",
      _embed: "wp:term",
      _fields: WORDPRESS_POST_LIST_FIELDS,
    }, { revalidate });
    if (Array.isArray(posts) && posts[0]?.slug) {
      post = posts[0];
      break;
    }
  }
  if (!post?.slug) return null;
  const categorySlug = post?._embedded?.["wp:term"]?.flat?.().find((term) => term?.taxonomy === "category")?.slug;
  return { slug: post.slug, categorySlug };
}
