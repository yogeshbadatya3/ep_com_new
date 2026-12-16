import { notFound } from "next/navigation";

import { getWeeklyOutlook } from "../../../../lib/weekly-outlook";
import { siteUrl } from "../../../../lib/routes";
import { getRobots } from "../../../../lib/seo-env";
import { WeeklyOutlookDetail } from "./weekly-outlook-detail";

export const dynamicParams = true;
export const dynamic = "force-dynamic";
export const revalidate = 0;

/* ==========================================================================
   METADATA
========================================================================== */
export async function generateMetadata({ params }) {
  const { slug } = await params;

  const symbol = String(slug || "")
    .trim()
    .toUpperCase();

  const stockLabel = symbol;
  // Same title as the live www.equitypandit.com/<symbol>-outlook-for-the-week/
  // pages, which already end with the brand
  const title = `${stockLabel} Outlook for the Week - EquityPandit`;

  const description =
    `Read the latest ${stockLabel} weekly technical outlook, ` +
    `including support, resistance, trading range and market outlook.`;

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
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

/* ==========================================================================
   PAGE
========================================================================== */
export default async function WeeklyOutlookStockPage({ params }) {
  const { slug } = await params;

  const symbol = String(slug || "")
    .trim()
    .toUpperCase();

  const outlook = await getWeeklyOutlook(slug);

  if (!outlook) {
    notFound();
  }

  const stock = outlook.stock;
  const stockLabel = stock?.displayName ?? stock?.symbol ?? symbol;
  const pageTitle = `${symbol} Outlook for the Week - EquityPandit`;
  const pageDescription =
    `Read the latest ${stockLabel} weekly technical outlook, ` +
    `including support, resistance, trading range and market outlook.`;

  const canonicalUrl = `${siteUrl}/weekly-outlook/${String(
    slug,
  ).toLowerCase()}`;

  /* ==========================================================================
     JSON-LD
  ========================================================================== */
  const datePublished = outlook.week.calculationFriday.toISOString();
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
        name: "EquityPandit",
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
        name: stockLabel,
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
        name: "EquityPandit",
        url: siteUrl,
      },

      author: {
        "@type": "Organization",
        name: "EquityPandit",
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
