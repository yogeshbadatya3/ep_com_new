import { notFound } from "next/navigation";
import { RouteContent } from "../../../components/route-content";
import { getAllKnownPaths, normalizePath, resolveRoute, routeToSlug } from "../../../lib/routes";
import { createRouteMetadata } from "../../route-metadata";

export const dynamicParams = true;
export const revalidate = 0;

export function generateStaticParams() {
  return getAllKnownPaths()
    .filter((path) => path !== "/")
    .filter((path) => !path.startsWith("/weekly-outlook/"))
    .filter((path) => !path.startsWith("/news/"))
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
    notFound();
  }

  return <RouteContent route={route} />;
}
