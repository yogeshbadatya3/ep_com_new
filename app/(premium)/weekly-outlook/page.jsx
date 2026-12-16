import {
  getMarketScanSectors,
  getMarketStocks,
} from "../../../lib/services/stocks";

import { getWeeklyOutlookWeek } from "../../../lib/weekly-outlook";
import { siteUrl } from "../../../lib/routes";
import { createRouteMetadata } from "../../route-metadata";
import { WeeklyOutlook } from "./weekly-outlook";
import { getRobots } from "../../../lib/seo-env.js";

const pageUrl = `${siteUrl}/weekly-outlook`;
// Same title as the live www.equitypandit.com/weekly-outlook/ page, which
// already ends with the brand
const pageTitle = "Weekly Outlook - EquityPandit";
const pageDescription =
  "Get the latest weekly stock market outlook, sector-wise analysis, and weekly outlook for Indian stocks. Check weekly market trends and stock outlook on EquityPandit.";
const weeklyOutlookFaqs = [
  {
    question: "What is a weekly stock outlook?",
    answer:
      "A weekly stock outlook is a market analysis for the week that summarizes a stock's expected trend, key price levels and possible trading range. It is informational and does not guarantee how the stock will perform.",
  },
  {
    question: "How do I find a stock's weekly outlook?",
    answer:
      "Use the sector filter on this page to browse the listed stocks, then select a stock to read its weekly outlook and analysis for the current week.",
  },
  {
    question: "How often is the weekly outlook updated?",
    answer:
      "Weekly outlooks are published for the new trading week. The dates shown beside each stock indicate the week covered by that outlook.",
  },
  {
    question: "What do support and resistance levels mean in a weekly outlook?",
    answer:
      "Support is a price area where buying interest may emerge, while resistance is an area where selling pressure may appear. These are technical reference levels, not certain price floors or ceilings.",
  },
  {
    question: "Should I make investment decisions based only on a weekly outlook?",
    answer:
      "No. A weekly outlook is one source of market information, not personalized investment advice. Consider your goals, risk tolerance and other relevant information before making a decision.",
  },
];

export const metadata = {
  ...createRouteMetadata("/weekly-outlook"),
  title: { absolute: pageTitle },
  description: pageDescription,
  keywords: [
    "weekly outlook",
    "stock market weekly outlook",
    "weekly stock outlook",
    "share market weekly outlook",
    "Indian stock market outlook",
    "stock market analysis",
    "weekly stock market analysis",
    "NSE weekly outlook",
    "BSE weekly outlook",
    "Equitypandit weekly outlook",
  ],
  robots: getRobots(),
  alternates: {
    canonical: "/weekly-outlook",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    siteName: "EquityPandit",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
  },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PAGE_SIZE = 15;

function getSectorCode(item) {
  return String(
    item?.sectorCode ?? item?.SectorCode ?? item?.code ?? item?.Code ?? "",
  ).trim();
}

function getSectorName(item) {
  return String(
    item?.sectorName ?? item?.SectorName ?? item?.name ?? item?.Name ?? "",
  ).trim();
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

function normalizeSectors(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((item) => ({
      code: getSectorCode(item),
      name: getSectorName(item),
    }))
    .filter((sector) => sector.code && sector.name)
    .map((sector) => ({
      code: String(sector.code).trim(),
      name: String(sector.name).trim(),
    }));
}

function formatListDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getStockRouteIdentifier(stock) {
  return String(
    stock?.symbol ??
      stock?.Symbol ??
      stock?.BSECode ??
      stock?.bseCode ??
      stock?.Sc_Code ??
      stock?.sc_code ??
      "",
  )
    .trim()
    .toUpperCase();
}

function getStockListLabel(stock, routeIdentifier) {
  // const symbol = String(stock?.symbol ?? stock?.Symbol ?? "").trim();
  const nseSymbol = String(stock?.symbol ?? stock?.Symbol ?? "").trim();
  const companyName = String(
    stock?.lname ??
      stock?.Lname ??
      stock?.LNAME ??
      stock?.companyName ??
      stock?.company_name ??
      stock?.coName ??
      stock?.co_name ??
      stock?.Co_Name ??
      stock?.name ??
      "",
  ).trim();
  // const isBseCode = /^\d+$/.test(symbol);

  // return (!isBseCode && symbol.toUpperCase()) || companyName || routeIdentifier;
  return nseSymbol.toUpperCase() || companyName || routeIdentifier;
}

export default async function WeeklyOutlookPage({ searchParams }) {
  const params = await searchParams;

  const currentPage = Math.max(1, Number(params?.page) || 1);
  const sectorCode = getStringParam(params?.sectorCode);

  const [stocks, sectorsResponse] = await Promise.all([
    getMarketStocks({
      currentPage,
      perPage:PAGE_SIZE,
      sectorCode,
    }),
    getMarketScanSectors({ perPage: 1000, currentPage: 1 }),
  ]);
  const sectors = normalizeSectors(
    sectorsResponse?.data ?? sectorsResponse ?? [],
  );

  const stockRows = (Array.isArray(stocks?.data) ? stocks.data : [])
    .map((stock) => {
      const symbol = getStockRouteIdentifier(stock);
      return {
        id: stock?.coCode ?? stock?.CoCode ?? symbol,
        symbol,
        label: getStockListLabel(stock, symbol),
      };
    })
    .filter((item) => item.symbol);

  /* ========================================================================
     PAGINATION
  ======================================================================== */
  const totalRecords = Number(stocks?.meta?.totalRecords) || 0;
  const totalPages = Math.max(1, Number(stocks?.meta?.totalPages) || 1);

  /* ========================================================================
     WEEK
  ======================================================================== */
  const week = getWeeklyOutlookWeek();
  const start = formatListDate(week.articleMonday);
  const end = formatListDate(week.articleFriday);

  /* ========================================================================
     JSON-LD
  ======================================================================== */
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${pageUrl}#webpage`,
      name: pageTitle,
      description: pageDescription,
      url: pageUrl,
      inLanguage: "en-IN",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "EquityPandit",
        url: siteUrl,
      },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      mainEntity: { "@id": `${pageUrl}#outlooks` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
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
          name: "Weekly Outlook",
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${pageUrl}#outlooks`,
      name: "Weekly Stock Outlooks",
      description:
        "Weekly technical outlooks for Indian stocks, including market trends, support, resistance and trading ranges.",
      url: pageUrl,
      numberOfItems: totalRecords,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: stockRows.map(({ symbol, label }, index) => ({
        "@type": "ListItem",
        position: (currentPage - 1) * PAGE_SIZE + index + 1,
        name: `${label} Weekly Outlook`,
        url: `${pageUrl}/${symbol.toLowerCase()}`,
      })),
    },
  ];
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: weeklyOutlookFaqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  /* ========================================================================
     RENDER
  ======================================================================== */
  return (
    <main className="weekly-outlook-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <WeeklyOutlook
        description={pageDescription}
        initialRows={stockRows}
        initialSectors={sectors}
        paginationMeta={stocks?.meta}
        perPage={PAGE_SIZE}
        initialFilters={{ sectorCode: sectorCode || "" }}
        currentPage={currentPage}
        start={start}
        end={end}
        faqs={weeklyOutlookFaqs}
      />
    </main>
  );
}
