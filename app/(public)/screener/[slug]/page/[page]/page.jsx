import { notFound } from "next/navigation";
import { MarketMoversPage } from "../../../../../../components/market-movers-page";
import { getMetaDescription, marketMoverPages } from "../../../../../../lib/market-movers";
import { getRobots } from '../../../../../../lib/seo-env.js';
import { siteUrl } from "../../../../../../lib/routes";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }) {
  const routeParams = await params;
  const page = Number(routeParams.page);
  const config = marketMoverPages[routeParams.slug];

  if (!config || !Number.isInteger(page) || page < 2) {
    return {
      title: "Screener Page Not Found",
      description: "The requested stock screener page could not be found.",
      keywords: ["stock screener", "EquityPandit"],
      robots: getRobots(),
    };
  }

  // The live site's title and description, with the page number
  const title = `${config.metaTitle} - Page ${page}`;
  const description = `${getMetaDescription(config)} Page ${page}.`;
  const path = `/screener/${routeParams.slug}/page/${page}`;

  return {
    title: { absolute: title },
    description,
    keywords: [...config.keywords, `${config.heading} page ${page}`],
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: `${siteUrl}${path}`,
      siteName: "EquityPandit",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PaginatedScreenerPage({ params, searchParams }) {
  const routeParams = await params;
  const page = Number(routeParams.page);
  const config = marketMoverPages[routeParams.slug];

  if (!config || !Number.isInteger(page) || page < 2) notFound();

  return (
    <MarketMoversPage
      slug={routeParams.slug}
      config={config}
      searchParams={await searchParams}
      currentPage={page}
      pagePath={`/screener/${routeParams.slug}/page/${page}`}
    />
  );
}
