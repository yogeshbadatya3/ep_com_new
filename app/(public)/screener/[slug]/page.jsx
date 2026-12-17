import { notFound } from "next/navigation";
import { MarketMoversPage } from "../../../../components/market-movers-page";
import { MarketScanPage, marketScanMetadata } from "../../../../components/market-scan-page";
import { getMetaDescription, marketMoverPages } from "../../../../lib/market-movers";
import { marketScanPages } from "../../../../lib/market-scan-pages";
import { createRouteMetadata } from "../../../route-metadata";

export const dynamic = "force-dynamic";

// Keep price and scan pages out of the general catch-all's client bundle.
export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (Object.hasOwn(marketScanPages, slug)) return marketScanMetadata(slug);
  if (!Object.hasOwn(marketMoverPages, slug)) notFound();

  const config = marketMoverPages[slug];
  const metadata = createRouteMetadata(`/screener/${slug}`);
  const description = getMetaDescription(config);
  return {
    ...metadata,
    title: { absolute: config.metaTitle },
    description,
    keywords: config.keywords,
    openGraph: { ...metadata.openGraph, title: config.metaTitle, description },
    twitter: { ...metadata.twitter, title: config.metaTitle, description },
  };
}

export default async function ScreenerPage({ params, searchParams }) {
  const { slug } = await params;
  const filters = await searchParams;
  if (Object.hasOwn(marketScanPages, slug)) {
    return <MarketScanPage slug={slug} config={marketScanPages[slug]} searchParams={filters} />;
  }
  if (!Object.hasOwn(marketMoverPages, slug)) notFound();

  return (
    <MarketMoversPage
      slug={slug}
      config={marketMoverPages[slug]}
      searchParams={filters}
      currentPage={Math.max(1, Number(filters?.page) || 1)}
    />
  );
}
