import { notFound } from "next/navigation";
import { MarketMoversPage } from "../../../../../../components/market-movers-page";
import { getMetaDescription, marketMoverPages } from "../../../../../../lib/market-movers";
import { getRobots } from '../../../../../../lib/seo-env.js';
import { siteUrl } from "../../../../../../lib/routes";

const config = marketMoverPages["top-gainers"];

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }) {
  const page = Number((await params).page);

  if (!Number.isInteger(page) || page < 2) {
    return {
      title: "Top Gainers Page Not Found",
      description: "The requested top gainers page could not be found.",
      keywords: config.keywords,
      robots: getRobots(),
    };
  }

  // The live site's title and description, with the page number
  const title = `${config.metaTitle} - Page ${page}`;
  const description = `${getMetaDescription(config)} Page ${page}.`;
  const path = `/screener/top-gainers/page/${page}`;

  return {
    title: { absolute: title },
    description,
    keywords: [...config.keywords, `top gainers page ${page}`],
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

export default async function TopGainersPaginatedPage({ params, searchParams }) {
  const page = Number((await params).page);
  if (!Number.isInteger(page) || page < 2) notFound();

  return <MarketMoversPage slug="top-gainers" config={config} searchParams={await searchParams} currentPage={page} pagePath={`/screener/top-gainers/page/${page}`} />;
}
