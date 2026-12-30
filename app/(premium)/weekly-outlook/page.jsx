import { Suspense } from "react";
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
const pageTitle = "Weekly Stock Market Outlook: Indian Stocks & Sectors";
const pageDescription =
  "Read this week’s Indian stock market outlook with sector trends, stock analysis, support, resistance and potential trading ranges.";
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
    images: [
      {
        url: `${siteUrl}/images/brand/favicon-192x192.png`,
        alt: "EquityPandit weekly stock market outlook",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [`${siteUrl}/images/brand/favicon-192x192.png`],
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
  const sectors = new Map();
  for (const item of rows) {
    const code = getSectorCode(item);
    const name = getSectorName(item);
    if (code && name && !sectors.has(code)) sectors.set(code, { code, name });
  }
  return [...sectors.values()].sort((a, b) => a.name.localeCompare(b.name));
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

function normalizeStocks(stocks) {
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

  const totalRecords = Number(stocks.meta?.totalRecords ?? stocks.meta?.total) || 0;
  const totalPages = Number(stocks.meta?.totalPages ?? stocks.meta?.pages) ||
    Math.ceil(totalRecords / PAGE_SIZE) || 1;
  return { stockRows, totalRecords, totalPages };
}

async function OutlookStructuredData({ stocks, currentPage }) {
  const { stockRows, totalRecords } = await stocks;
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
        name: "EquityPandit Media",
        url: siteUrl,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "EquityPandit Media",
        url: siteUrl,
      },
      about: [
        { "@type": "Thing", name: "Indian stock market weekly outlook" },
        { "@type": "Thing", name: "Stock market technical analysis" },
        { "@type": "Thing", name: "Sector market trends" },
      ],
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      mainEntity: { "@id": `${pageUrl}#outlooks` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: pageTitle,
      description:
        "Read weekly Indian stock market analysis with sector trends, stock outlooks, support and resistance levels, and potential trading ranges.",
      url: pageUrl,
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "Weekly Stock Market Outlook",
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
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default async function WeeklyOutlookPage({ searchParams }) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const sectorCode = getStringParam(params?.sectorCode);

  // Start both feeds together. The list and its JSON-LD share one stock request.
  const stocks = getMarketStocks({ currentPage, perPage: PAGE_SIZE, sectorCode })
    .then(normalizeStocks);
  const sectors = getMarketScanSectors({ perPage: 1000, currentPage: 1 })
    .then(normalizeSectors);
  const week = getWeeklyOutlookWeek();
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: weeklyOutlookFaqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main id="main-content" className="weekly-outlook-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <WeeklyOutlook
        description={pageDescription}
        stocks={stocks}
        sectors={sectors}
        perPage={PAGE_SIZE}
        sectorCode={sectorCode || ""}
        currentPage={currentPage}
        start={formatListDate(week.articleMonday)}
        end={formatListDate(week.articleFriday)}
        faqs={weeklyOutlookFaqs}
      />
      <Suspense fallback={null}>
        <OutlookStructuredData stocks={stocks} currentPage={currentPage} />
      </Suspense>
    </main>
  );
}
