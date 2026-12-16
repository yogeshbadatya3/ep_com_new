import { redirect } from "next/navigation";
import { createRouteMetadata } from "../../../route-metadata";
import { ClosedIpos } from "./closed-ipo";
import {
  getIpoPagination,
  getIpoPageHref,
  getIpoCompanyName,
  getIpoSlug,
  getClosedIpos,
} from "../../../../lib/services/ipo";
import { siteUrl } from "../../../../lib/routes";
import { getIpoNews } from "../../../../lib/services/news";
import { getRobots } from '../../../../lib/seo-env.js';

const description =
  "Explore recently closed IPOs in India with issue dates, price bands, subscription details, listing information and other important IPO details.";
const pageUrl = `${siteUrl}/ipo/closed`;
const pageTitle = "Closed IPOs: Dates & Prices";
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "Equitypandit Financial Services Pvt. Ltd.";
const pageKeywords = [
  "closed IPOs",
  "recently closed IPOs",
  "past IPOs in India",
  "IPO listing details",
  "IPO issue price",
  "IPO subscription details",
  "NSE IPO history",
  "BSE IPO history",
];

const routeMetadata = createRouteMetadata("/ipo/closed");
const baseMetadata = {
  ...routeMetadata,
  title: pageTitle,
  description,
  keywords: pageKeywords,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/ipo/closed",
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
  const url = `${siteUrl}${getIpoPageHref("closed", page, perPage)}`;
  const title = `${pageTitle}${page > 1 ? ` - Page ${page}` : ""}`;
  return {
    ...baseMetadata,
    title,
    robots: getRobots(),
    alternates: { ...baseMetadata.alternates, canonical: url },
    openGraph: { ...baseMetadata.openGraph, title, url },
    twitter: { ...baseMetadata.twitter, title },
  };
}

export default async function ClosedIposPage({ searchParams }) {
  async function loadIpoNews(page) {
    "use server";
    return getIpoNews({ page, perPage: 5 });
  }

  const params = await searchParams;
  const initialRows = await getClosedIpos();
  const pagination = getIpoPagination(params, initialRows.length);
  const { page, perPage } = pagination;
  const path = getIpoPageHref("closed", page, perPage);
  if ((params.page !== undefined && params.page !== (page > 1 ? String(page) : undefined)) ||
      params.perPage !== undefined) {
    redirect(path);
  }
  const url = `${siteUrl}${path}`;
  const offset = (page - 1) * perPage;
  const visibleRows = initialRows.slice(offset, offset + perPage);


  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: "Closed IPOs in India",
    description: description,
    inLanguage: "en-IN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
    },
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
          name: "Closed IPOs",
          item: `${siteUrl}/ipo/closed`,
        },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: "Closed IPOs in India",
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
      <ClosedIpos
        initialRows={visibleRows}
        loadIpoNews={loadIpoNews}
        description={description}
        pagination={pagination}
      />
    </main>
  );
}
