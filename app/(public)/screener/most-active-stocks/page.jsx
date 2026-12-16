import { MarketMoversPage } from "../../../../components/market-movers-page";
import { getMetaDescription, marketMoverPages } from "../../../../lib/market-movers";
import { getRobots } from '../../../../lib/seo-env.js';
import { createRouteMetadata } from "../../../route-metadata";

const config = marketMoverPages["most-active-stocks"];
const routeMetadata = createRouteMetadata("/screener/most-active-stocks");

export const metadata = {
  ...routeMetadata,
  // Same <title> as the live site, so skip the layout template
  title: { absolute: config.metaTitle },
  description: getMetaDescription(config),
  keywords: config.keywords,
  robots: getRobots(),
  alternates: { ...routeMetadata.alternates, canonical: "/screener/most-active-stocks" },
  openGraph: {
    ...routeMetadata.openGraph,
    title: config.metaTitle,
    description: getMetaDescription(config),
  },
  twitter: {
    ...routeMetadata.twitter,
    title: config.metaTitle,
    description: getMetaDescription(config),
  },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function MostActiveStocksPage({ searchParams }) {
  const params = await searchParams;
  return (
    <MarketMoversPage
      slug="most-active-stocks"
      config={config}
      searchParams={params}
      currentPage={Math.max(1, Number(params?.page) || 1)}
    />
  );
}
