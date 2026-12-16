import { notFound } from "next/navigation";
import { RouteContent } from "../../../components/route-content";
import { MarketMoversPage } from "../../../components/market-movers-page";
import { getMetaDescription, marketMoverPages } from "../../../lib/market-movers";
import { MarketScanPage, marketScanMetadata } from "../../../components/market-scan-page";
import { marketScanPages } from "../../../lib/market-scan-pages";
import { getAllKnownPaths, normalizePath, resolveRoute, routeToSlug } from "../../../lib/routes";
import { createRouteMetadata } from "../../route-metadata";

export const dynamicParams = true;
export const revalidate = 0;

export function generateStaticParams() {
  return getAllKnownPaths()
    .filter((path) => path !== "/")
    .filter((path) => !path.startsWith("/weekly-outlook/"))
    .filter((path) => resolveRoute(routeToSlug(path))?.dynamic)
    .filter((path) => {
      const slug = routeToSlug(path);
      return !marketMoverPages[slug[slug.length - 1]];
    })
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

  const scanSlug = slug[slug.length - 1];
  if (route.group === "screener" && marketScanPages[scanSlug]) {
    return marketScanMetadata(scanSlug);
  }

  const routeMetadata = createRouteMetadata(route.canonicalPath);
  const marketConfig = marketMoverPages[scanSlug];

  // Penny stocks and stocks under ₹X: the same <title> and description as
  // the live site, like the other market mover pages
  if (route.group === "screener" && marketConfig) {
    return {
      ...routeMetadata,
      title: { absolute: marketConfig.metaTitle },
      description: getMetaDescription(marketConfig),
      keywords: marketConfig.keywords,
      openGraph: {
        ...routeMetadata.openGraph,
        title: marketConfig.metaTitle,
        description: getMetaDescription(marketConfig)
      },
      twitter: {
        ...routeMetadata.twitter,
        title: marketConfig.metaTitle,
        description: getMetaDescription(marketConfig)
      }
    };
  }

  return routeMetadata;
}

export default async function DynamicRoutePage({ params, searchParams }) {
  const { slug } = await params;
  const route = resolveRoute(slug);

  if (!route) {
    notFound();
  }

  const screenSlug = slug[slug.length - 1];
  const marketConfig = marketMoverPages[screenSlug];

  if (route.group === "screener" && marketScanPages[screenSlug]) {
    return (
      <MarketScanPage
        slug={screenSlug}
        config={marketScanPages[screenSlug]}
        searchParams={await searchParams}
      />
    );
  }

  if (route.group === "screener" && marketConfig) {
    return (
      <MarketMoversPage
        slug={screenSlug}
        config={marketConfig}
        searchParams={await searchParams}
      />
    );
  }

  return <RouteContent route={route} />;
}
