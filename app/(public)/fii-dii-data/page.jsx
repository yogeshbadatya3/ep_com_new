import { Suspense } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { logoPath } from "../../../components/equity-pandit-logo";
import { getBreadcrumbs } from "../../../lib/page-data";
import { createRouteMetadata } from "../../route-metadata";
import { siteUrl } from "../../../lib/routes";
import { getFiiDiiActivity } from "../../../lib/services/fii-dii";
import FiiDiiDataPageClient, { ActivityLoading } from "./fii-dii-page-client";
import FiiDiiSidebar from "./fii-dii-sidebar";
import { getRobots } from "../../../lib/seo-env.js";
import { StickySidebar } from "../../../components/common/sticky-sidebar";

// No trailing slash, same as the canonical (/fii-dii-data/ redirects)
const pageUrl = `${siteUrl}/fii-dii-data`;
// Same title as the live www.equitypandit.com/fii-dii-data/ page, without the
// layout's " | EquityPandit"
const pageTitle = "FII DII Data: Live FII & DII Trading Activity on NSE & BSE";
const pageDescription =
  "See FII and DII cash, F&O and net flows to track institutional buying and selling and assess Indian market sentiment.";
const publisherName = "EquityPandit Media";
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const logoUrl = `${siteUrl}${logoPath}`;
const websiteId = `${siteUrl}/#website`;
const organizationId = `${siteUrl}/#organization`;
const logoId = `${siteUrl}/#/schema/logo/image/`;
const pageKeywords = [
  "fii and dii activity",
  "dii fii activity",
  "fiis diis activity nse",
  "fii selling data",
  "fii and dii activity today",
  "fii dii activity today",
  "fii sell data",
  "dii and fii data",
  "dii and fii activity",
  "fii dii data today nse",
  "fii buying today",
  "fii activity today",
  "today fii and dii data",
  "fii & dii data today",
  "fii and dii trading activity",
  "fii and dii activity nse",
  "fii and dii trading activity today",
  "fii and dii activity in indian stock market",
  "fii dii activity f&o",
  "how to track fii and dii activity live",
  "fii dii data activity today",
  "fii investment today",
];
const routeMetadata = createRouteMetadata("/fii-dii-data");

export const metadata = {
  ...routeMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  keywords: pageKeywords,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/fii-dii-data",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    siteName: "EquityPandit",
    type: "website",
    locale: "en_US",
    images: [{ url: pageImage, width: 192, height: 192, alt: pageTitle }],
  },
  twitter: {
    ...routeMetadata.twitter,
    title: pageTitle,
    description: pageDescription,
    images: [pageImage],
  },
};
export const revalidate = 0;

const fiiDiiFaqs = [
  [
    "What is FII & DII trading activity?",
    "It tracks the buying and selling by Foreign Institutional Investors (FIIs) and Domestic Institutional Investors (DIIs) in Indian markets.",
  ],
  [
    "Why does FII & DII data matter?",
    "Institutional fund flows impact market trends, with FII buying driving rallies and selling causing corrections.",
  ],
  [
    "How do traders use FII & DII data?",
    "Traders analyse net inflows and outflows to identify trends, spot opportunities, and make informed market decisions.",
  ],
  [
    "How does DII activity affect the market?",
    "DIIs often counterbalance FII movements, providing stability by buying when FIIs sell and vice versa.",
  ],
];

async function fetchFiiDiiActivity(params) {
  "use server";

  return getFiiDiiActivityWithFallback({
    year: params?.year,
    month: params?.month,
    type: params?.type,
    revalidate,
  });
}

export default function FiiDiiDataPage() {
  const defaultPeriod = getDefaultPeriod();
  const activity = getFiiDiiActivityWithFallback({
    year: String(defaultPeriod.year),
    month: String(defaultPeriod.month),
    type: "cash",
    revalidate,
  });

  return (
    <main id="main-content" className="fii-dii-page">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={getBreadcrumbs("/fii-dii-data")} prefetch={false} />
            <Suspense fallback={<ActivityLoading description={pageDescription} />}>
              <ActivityResults activity={activity} />
            </Suspense>
          </div>
          <StickySidebar as="aside" className="col-12 col-xl-3">
            <FiiDiiSidebar />
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

// The dataset metadata and the filters must use the same resolved month,
// including when the requested month has no trading days yet.
async function ActivityResults({ activity }) {
  const initialActivity = await activity;
  const structuredData = getStructuredData(initialActivity.period);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <FiiDiiDataPageClient
        initialRows={initialActivity.rows}
        initialPeriod={initialActivity.period}
        fetchActivity={fetchFiiDiiActivity}
        description={pageDescription}
      />
    </>
  );
}

async function getFiiDiiActivityWithFallback({
  year,
  month,
  type = "cash",
  revalidate,
} = {}) {
  const requestedPeriod = normalizePeriod({ year, month });
  const requestedRows = await getFiiDiiActivity({
    year: requestedPeriod.year,
    month: requestedPeriod.month,
    type,
    revalidate,
  });

  if (hasUsableFiiDiiRows(requestedRows)) {
    return { rows: requestedRows, period: requestedPeriod };
  }

  // Without year/month the API returns every row, so it tells us the latest month
  // that has data. Its "Month till date" row is an all-time total, so that month
  // is fetched again to get the right summary.
  const latestPeriod = getLatestFiiDiiPeriod(
    await getFiiDiiActivity({ type, revalidate }),
  );

  if (latestPeriod && isPeriodBefore(latestPeriod, requestedPeriod)) {
    const latestRows = await getFiiDiiActivity({
      year: latestPeriod.year,
      month: latestPeriod.month,
      type,
      revalidate,
    });

    if (hasUsableFiiDiiRows(latestRows)) {
      return { rows: latestRows, period: latestPeriod };
    }
  }

  return {
    rows: [],
    period: requestedPeriod,
  };
}

function getStructuredData(period = getDefaultPeriod()) {
  const normalizedPeriod = normalizePeriod(period);
  const temporalCoverage = `${normalizedPeriod.year}-${normalizedPeriod.month}`;
  const dateModified = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name: pageTitle,
        description: pageDescription,
        inLanguage: "en-US",
        isPartOf: { "@id": websiteId },
        primaryImageOfPage: { "@id": `${pageUrl}#primaryimage` },
        image: { "@id": `${pageUrl}#primaryimage` },
        thumbnailUrl: pageImage,
        dateModified,
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#dataset` },
        potentialAction: [{ "@type": "ReadAction", target: [pageUrl] }],
      },
      {
        "@type": "ImageObject",
        inLanguage: "en-US",
        "@id": `${pageUrl}#primaryimage`,
        url: pageImage,
        contentUrl: pageImage,
        width: 192,
        height: 192,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${siteUrl}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "FII & DII Activity",
          },
        ],
      },
      {
        "@type": "Dataset",
        "@id": `${pageUrl}#dataset`,
        name: pageTitle,
        description:
          "Daily Foreign Institutional Investor and Domestic Institutional Investor buying, selling and net market activity in Rs crore.",
        url: pageUrl,
        creator: { "@id": organizationId },
        publisher: { "@id": organizationId },
        temporalCoverage,
        dateModified,
        spatialCoverage: {
          "@type": "Country",
          name: "India",
        },
        keywords: pageKeywords,
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: fiiDiiFaqs.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: {
            "@type": "Answer",
            text: answer,
          },
        })),
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${siteUrl}/`,
        name: "EquityPandit Media",
        description:
          "EquityPandit | Breaking News, NSE/BSE, Share Price, Nifty, Sensex Today",
        publisher: { "@id": organizationId },
        potentialAction: [
          {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${siteUrl}/?s={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
          },
        ],
        inLanguage: "en-US",
      },
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "EquityPandit Media",
        url: `${siteUrl}/`,
        logo: {
          "@type": "ImageObject",
          inLanguage: "en-US",
          "@id": logoId,
          url: logoUrl,
          contentUrl: logoUrl,
          width: 235,
          height: 39,
          caption: "Equitypandit",
        },
        image: { "@id": logoId },
      },
    ],
  };
}

function getDefaultPeriod() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "numeric",
    timeZone: "Asia/Kolkata",
  }).formatToParts(new Date());

  return {
    year: Number(parts.find((part) => part.type === "year")?.value) || 2026,
    month: Number(parts.find((part) => part.type === "month")?.value) || 1,
  };
}

function normalizePeriod({ year, month }) {
  const defaultPeriod = getDefaultPeriod();
  const safeYear = Number(year) || defaultPeriod.year;
  const safeMonth = Math.min(
    Math.max(Number(month) || defaultPeriod.month, 1),
    12,
  );

  return {
    year: String(safeYear),
    month: String(safeMonth).padStart(2, "0"),
  };
}

function getLatestFiiDiiPeriod(rows) {
  if (!Array.isArray(rows)) {
    return null;
  }

  let latestDate = "";
  for (const row of rows) {
    const date = String(row?.date ?? "");
    if (date > latestDate && /^\d{4}-\d{2}/.test(date)) latestDate = date;
  }

  if (!latestDate) {
    return null;
  }

  return { year: latestDate.slice(0, 4), month: latestDate.slice(5, 7) };
}

function isPeriodBefore(period, otherPeriod) {
  return `${period.year}-${period.month}` < `${otherPeriod.year}-${otherPeriod.month}`;
}

function hasUsableFiiDiiRows(rows) {
  if (!Array.isArray(rows)) {
    return false;
  }

  return rows.some((row) => row?.date && row.date !== "Month till date");
}
