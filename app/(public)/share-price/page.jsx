import {
  getMarketScanSectors,
  getMarketStocks,
} from "../../../lib/services/stocks";

import { createRouteMetadata } from "../../route-metadata";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env";
import { SharePrice } from "./share-price";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Same description as the live www.equitypandit.com/shareprice/ page (the
// title is metaTitle in lib/routes.js)
const description =
  "Check share price and analysis of top companies. Get real-time updates, historical data, and expert insights to make informed investment decisions.";
const pageUrl = `${siteUrl}/share-price`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "Equitypandit Financial Services Pvt. Ltd.";
const routeMetadata = createRouteMetadata("/share-price");

export const metadata = {
  ...routeMetadata,
  description,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/share-price",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    description,
    url: pageUrl,
    locale: "en_IN",
    images: [{ url: pageImage, width: 192, height: 192, alt: routeMetadata.openGraph.title }],
  },
  twitter: {
    ...routeMetadata.twitter,
    description,
    images: [pageImage],
  },
};

const PAGE_SIZE_OPTIONS = [10, 25, 50];

/* ==========================================================================
   Helpers
========================================================================== */
function getNumberParam(value) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : undefined;
}

function getStringParam(value) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

/* ==========================================================================
   Page
========================================================================== */
export default async function SharePricePage({ searchParams }) {
  const params = await searchParams;

  /* ==========================================================================
     Pagination
  ========================================================================== */
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const requestedPerPage = Number(params?.perPage);
  const perPage = PAGE_SIZE_OPTIONS.includes(requestedPerPage)
    ? requestedPerPage
    : 10;

  /* ==========================================================================
     Filters
  ========================================================================== */
  const search = getStringParam(params?.search);
  const sectorCode = getStringParam(params?.sectorCode);
  const marketCapType = getStringParam(params?.marketCapType);
  const minMarketCap = getNumberParam(params?.minMarketCap);
  const maxMarketCap = getNumberParam(params?.maxMarketCap);
  const minPrice = getNumberParam(params?.minPrice);
  const maxPrice = getNumberParam(params?.maxPrice);
  const exchange = getStringParam(params?.exchange)?.toLowerCase();

  /* ==========================================================================
     API
  ========================================================================== */
  const [stocks, sectors] = await Promise.all([
    getMarketStocks({
      currentPage,
      perPage,
      search,
      sectorCode,
      marketCapType,
      minMarketCap,
      maxMarketCap,
      minPrice,
      maxPrice,
      exchange,
    }),

    getMarketScanSectors({
      perPage: 1000,
      currentPage: 1,
    }),
  ]);

  /* ==========================================================================
     Normalized filters
  ========================================================================== */
  const initialFilters = {
    search: search || "",
    sectorCode: sectorCode || "",
    marketCapType: marketCapType || "",
    minMarketCap: minMarketCap !== undefined ? minMarketCap : null,
    maxMarketCap: maxMarketCap !== undefined ? maxMarketCap : null,
    minPrice: minPrice !== undefined ? minPrice : null,
    maxPrice: maxPrice !== undefined ? maxPrice : null,
    exchange: exchange || "",
  };

  /* ==========================================================================
     Structured Data
  ========================================================================== */
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: "Latest Share Prices in India: NSE & BSE Stocks",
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
          name: "Share Price",
          item: pageUrl,
        },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: "Indian Company Share Prices",
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      numberOfItems: stocks?.meta?.totalRecords || stocks?.data?.length || 0,
      itemListElement: (stocks?.data || []).map((stock, position) => ({
        "@type": "ListItem",
        position: (currentPage - 1) * perPage + position + 1,
        name: stock.coName || stock.symbol,
        ...(stock.symbol
          ? { url: `${siteUrl}/share-price/${toSlug(stock.symbol)}` }
          : {}),
      })),
    },
  };

  /* ==========================================================================
     Render
  ========================================================================== */
  return (
    <main className="share-price-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <SharePrice
        description={description}
        initialRows={stocks?.data || []}
        initialSectors={sectors?.data || sectors || []}
        paginationMeta={stocks?.meta}
        currentPage={currentPage}
        perPage={perPage}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        initialFilters={initialFilters}
      />
    </main>
  );
}

function toSlug(value) {
  return String(value || "stock")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
