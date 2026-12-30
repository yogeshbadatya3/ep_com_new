import { cache } from "react";
import { notFound } from "next/navigation";

import {
  getWeeklyOutlookForStock,
  getWeeklyOutlookStock,
} from "../../../../lib/weekly-outlook";
import { siteUrl } from "../../../../lib/routes";
import { getRobots } from "../../../../lib/seo-env";
import { toJsonLdDate } from "../../../lib/utils/jsonld-date";
import { WeeklyOutlookDetail } from "./weekly-outlook-detail";

export const dynamicParams = true;
export const dynamic = "force-dynamic";
export const revalidate = 0;

// Resolve the stock once across metadata and render, without making metadata
// wait for the chart prediction request.
const getCachedWeeklyOutlookStock = cache((slug) => getWeeklyOutlookStock(slug));
const getCachedWeeklyOutlook = cache(async (slug) =>
  getWeeklyOutlookForStock(await getCachedWeeklyOutlookStock(slug)),
);

function getStockSeoCopy(outlook, slug) {
  const fallbackSymbol = String(slug || "").trim().toUpperCase();
  const symbol = String(outlook?.stock?.symbol || fallbackSymbol).trim().toUpperCase();
  const stockLabel = String(
    outlook?.stock?.name || outlook?.stock?.displayName || symbol,
  ).trim();
  const title = `${symbol} Weekly Outlook: Key Levels | EquityPandit`;
  const description =
    `See the ${stockLabel} weekly outlook with technical analysis, key support and resistance levels, and the expected trading range.`;

  return { symbol, stockLabel, title, description };
}

/* ==========================================================================
   METADATA
========================================================================== */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const stock = await getCachedWeeklyOutlookStock(slug);

  if (!stock) {
    return {
      title: "Weekly Stock Outlook | EquityPandit",
      robots: getRobots(),
    };
  }

  const { symbol, stockLabel, title, description } = getStockSeoCopy(
    { stock },
    slug,
  );

  const canonicalUrl = `${siteUrl}/weekly-outlook/${String(
    slug,
  ).toLowerCase()}`;

  return {
    title: { absolute: title },
    description,
    keywords: [
      `${stockLabel} weekly outlook`,
      `${stockLabel} weekly technical outlook`,
      `${stockLabel} stock outlook`,
      `${stockLabel} support resistance`,
      `${stockLabel} trading range`,
      "weekly stock outlook",
      "stock market weekly outlook",
      "EquityPandit",
    ],
    robots: getRobots(),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "EquityPandit",
      type: "article",
      images: [
        {
          url: `${siteUrl}/images/brand/favicon-192x192.png`,
          alt: `${symbol} weekly stock outlook from EquityPandit`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}/images/brand/favicon-192x192.png`],
    },
  };
}

/* ==========================================================================
   PAGE
========================================================================== */
export default async function WeeklyOutlookStockPage({ params }) {
  const { slug } = await params;

  const outlook = await getCachedWeeklyOutlook(slug);

  if (!outlook) {
    notFound();
  }

  const stock = outlook.stock;
  const { stockLabel, title: pageTitle, description: pageDescription } =
    getStockSeoCopy(outlook, slug);

  const canonicalUrl = `${siteUrl}/weekly-outlook/${String(
    slug,
  ).toLowerCase()}`;

  /* ==========================================================================
     JSON-LD
  ========================================================================== */
  const datePublished = toJsonLdDate(outlook.week.calculationFriday);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${canonicalUrl}#webpage`,
      name: pageTitle,
      description: pageDescription,
      url: canonicalUrl,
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
      breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` },
      mainEntity: { "@id": `${canonicalUrl}#article` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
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
          item: `${siteUrl}/weekly-outlook`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: pageTitle,
          item: canonicalUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${canonicalUrl}#article`,
      headline: pageTitle,
      description: pageDescription,
      image: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/brand/favicon-192x192.png`,
        caption: `${stockLabel} weekly stock outlook from EquityPandit`,
      },
      url: canonicalUrl,
      datePublished,
      dateModified: datePublished,
      articleSection: "Weekly Outlook",
      inLanguage: "en-IN",

      mainEntityOfPage: {
        "@id": `${canonicalUrl}#webpage`,
      },

      about: {
        "@type": "Corporation",
        name: stock?.name ?? stockLabel,
        ...(stock?.symbol
          ? {
              tickerSymbol: String(stock.symbol).trim().toUpperCase(),
            }
          : {}),
        ...(stock?.ISIN || stock?.Isin || stock?.isin || stock?.ISIN_Code
          ? {
              isin: stock.ISIN ?? stock.Isin ?? stock.isin ?? stock.ISIN_Code,
            }
          : {}),
      },

      publisher: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },

      author: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },
    },
  ];

  return (
    <>
      {/* ====================================================================
          JSON-LD
      ==================================================================== */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <WeeklyOutlookDetail outlook={outlook} />
    </>
  );
}
