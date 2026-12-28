import { redirect } from "next/navigation";
import { createRouteMetadata } from "../../../route-metadata";
import { OpenIpos } from "./open-ipo";
import {
  getIpoCompanyName,
  getIpoSlug,
  getIpoPagination,
  getIpoPageHref,
  getOpenIpos,
} from "../../../../lib/services/ipo";
import { siteUrl } from "../../../../lib/routes";
import { getIpoNews } from "../../../../lib/services/news";
import { getMarketPredictions } from "../../../../lib/services/predictions";
import { getRobots } from '../../../../lib/seo-env.js';

const description =
  "Explore open IPOs in India with issue dates, price bands, lot sizes, subscription status and listing details.";
const pageUrl = `${siteUrl}/ipo/open`;
const pageTitle = "Open IPOs in India: Dates, Price Bands & Details";
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "Equitypandit Financial Services Pvt. Ltd.";
const pageKeywords = [
  "open IPOs",
  "current IPOs in India",
  "IPO open today",
  "ongoing IPOs",
  "IPO dates",
  "IPO price band",
  "IPO GMP",
  "NSE IPO",
  "BSE IPO",
];

const routeMetadata = createRouteMetadata("/ipo/open");
const baseMetadata = {
  ...routeMetadata,
  title: { absolute: pageTitle },
  description,
  keywords: pageKeywords,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/ipo/open",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: pageTitle,
    description,
    url: pageUrl,
    siteName: "EquityPandit",
    type: "website",
    locale: "en_IN",
    images: [{ url: pageImage, width: 192, height: 192, alt: pageTitle }],
  },
  twitter: {
    ...routeMetadata.twitter,
    title: pageTitle,
    description,
    images: [pageImage],
  },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const requestedPage = Number(params.page);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const perPage = 9;
  const url = `${siteUrl}${getIpoPageHref("open", page, perPage)}`;
  const title = `${pageTitle}${page > 1 ? ` - Page ${page}` : ""}`;
  return {
    ...baseMetadata,
    title: { absolute: title },
    robots: getRobots(),
    alternates: { ...baseMetadata.alternates, canonical: url },
    openGraph: { ...baseMetadata.openGraph, title, url },
    twitter: { ...baseMetadata.twitter, title },
  };
}

export default async function OpenIposPage({ searchParams }) {
  async function loadIpoNews(page) {
    "use server";
    return getIpoNews({ page, perPage: 5 });
  }

  const params = await searchParams;
  const initialRows = await getOpenIpos();
  const pagination = getIpoPagination(params, initialRows.length);
  const { page, perPage } = pagination;
  const path = getIpoPageHref("open", page, perPage);
  if ((params.page !== undefined && params.page !== (page > 1 ? String(page) : undefined)) ||
      params.perPage !== undefined) {
    redirect(path);
  }
  const url = `${siteUrl}${path}`;
  const offset = (page - 1) * perPage;
  const visibleRows = initialRows.slice(offset, offset + perPage);
  const marketPredictionsPromise = getMarketPredictions(undefined, {
    symbols: ["NIFTY", "BANKNIFTY", "SENSEX"],
  }).catch(() => []);


  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: `${pageTitle}${page > 1 ? ` - Page ${page}` : ""}`,
    description,
    inLanguage: "en-IN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
    },
    publisher: { "@id": `${siteUrl}/#organization` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "IPO",
          item: `${siteUrl}/ipo`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: `${pageTitle}${page > 1 ? ` - Page ${page}` : ""}`,
          item: url,
        },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: `${pageTitle}${page > 1 ? ` - Page ${page}` : ""}`,
      numberOfItems: initialRows.length,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: visibleRows.map((item, index) => ({
        "@type": "ListItem",
        position: offset + index + 1,
        name: `${getIpoCompanyName(item)} IPO`,
        url: `${siteUrl}/ipo/${getIpoSlug(getIpoCompanyName(item))}`,
      })),
    },
  };

  return (
    <main className="ipo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <OpenIpos
        initialRows={visibleRows}
        loadIpoNews={loadIpoNews}
        description={description}
        pagination={pagination}
        marketPredictionsPromise={marketPredictionsPromise}
      />
    </main>
  );
}
