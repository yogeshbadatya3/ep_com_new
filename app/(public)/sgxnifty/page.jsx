import { Suspense } from "react";
import { getRobots } from "../../../lib/seo-env";
import { siteUrl } from "../../../lib/routes";
import { toJsonLdDate } from "../../lib/utils/jsonld-date";
import { createRouteMetadata } from "../../route-metadata";
import {
  getGiftNiftyQuote,
  getNiftyFutureQuote,
} from "../../../lib/services/derivatives";
import SgxNiftyPageClient from "./sgx-nifty-page-client";
import { sgxNiftyFaqItems } from "./sgx-nifty-faqs";
import { getMarketPredictions } from "../../../lib/services/predictions";
import { MarketPulseCard } from "../../../components/common/market-pulse-card";
import { EP_ORIGIN } from "../../../lib/server-api-config";
import { fetchEpJson } from "../../../lib/services/clients/ep-origin-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Same title and description as the live www.equitypandit.com/sgxnifty/
// page. The title is used as is, without the layout's " | EquityPandit".
const title = "SGX Nifty Live Price Today | Market Cues & Analysis";
const description =
  "Follow SGX Nifty live price and Nifty 50 opening cues. Explore SGX Nifty history, trading hours, and futures context.";
// No trailing slash: /sgxnifty/ redirects to /sgxnifty (trailingSlash: false)
// and the sitemap lists /sgxnifty.
const path = "/sgxnifty";
const canonical = `${siteUrl}${path}`;
const shareImage = {
  url: "/images/markets/sgx-nifty/sgx-nifty-og.png",
  width: 1200,
  height: 630,
  alt: "SGX Nifty Live - Now GIFT Nifty - EquityPandit",
};
const keywords = [
  "SGX Nifty",
  "SGX Nifty live",
  "SGX Nifty live price",
  "SGX Nifty today",
  "SGX Nifty timing",
  "SGX Nifty futures",
  "SGX Nifty vs GIFT Nifty",
  "GIFT Nifty",
  "GIFT Nifty live",
  "Nifty futures",
  "Nifty 50 futures",
  "Indian stock market opening",
  "Nifty market prediction",
];
const routeMetadata = createRouteMetadata("/sgxnifty");

export const metadata = {
  ...routeMetadata,
  title: { absolute: title },
  description,
  keywords,
  authors: [{ name: "EquityPandit Media" }],
  creator: "EquityPandit Media",
  publisher: "EquityPandit Media",
  category: "Finance",
  robots: getRobots(),
  alternates: { ...routeMetadata.alternates, canonical: path },
  openGraph: {
    ...routeMetadata.openGraph,
    title,
    description,
    url: canonical,
    siteName: "EquityPandit",
    type: "website",
    locale: "en_IN",
    images: [shareImage],
  },
  twitter: {
    ...routeMetadata.twitter,
    card: "summary_large_image",
    site: "@equitypandit",
    title,
    description,
    images: [{ url: shareImage.url, alt: shareImage.alt }],
  },
};

export default function SgxNiftyPage() {
  // Start both feeds now. Only the prediction needs to wait for both.
  const quote = getGiftNiftyQuote(0);
  const prediction = Promise.all([quote, getNiftyFutureQuote(0)]).then(
    ([sgx, future]) =>
      sgx && future?.LTP
        ? generatePredictionMessage(Number(sgx.Price), Number(future.LTP))
        : null,
  );
  const marketPredictionsPromise = getMarketPredictions(undefined, {
    symbols: ["NIFTY", "BANKNIFTY", "SENSEX"],
  }).catch(() => []);
  const faqStructuredData = getFaqStructuredData();
  const showMarketPrediction = !isWithinMarketHours();

  return (
    <>
      <Suspense fallback={null}>
        <QuoteStructuredData quote={quote} />
      </Suspense>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <SgxNiftyPageClient
        quotePromise={quote}
        predictionPromise={prediction}
        showMarketPrediction={showMarketPrediction}
        marketPredictionsPromise={marketPredictionsPromise}
        marketPulse={
          <Suspense fallback={<MarketPulseCard loading />}>
            <SgxMarketPulse />
          </Suspense>
        }
      />
    </>
  );
}

async function SgxMarketPulse() {
  const path = EP_ORIGIN.endsWith("/v1")
    ? "users/market-pulse"
    : "v1/users/market-pulse";
  const payload = await fetchEpJson(path, { timeoutMs: 5000 });
  const data = payload?.status && payload.data?.trend ? payload.data : null;

  return <MarketPulseCard data={data} />;
}

async function QuoteStructuredData({ quote }) {
  const sgx = await quote;
  const structuredData = getStructuredData(toIsoDate(sgx?.TradeTime));
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function generatePredictionMessage(sgxPrice, niftyFutPrice) {
  const diff = Math.floor(sgxPrice - niftyFutPrice);

  if (diff > 5) {
    return {
      text: "GIFT Nifty indicates that Nifty will open around",
      value: `${formatInteger(diff)} pts. positive`,
      className: "text-success",
      suffix: " in the next trading session.",
    };
  }

  if (diff < -5) {
    return {
      text: "GIFT Nifty indicates that Nifty will open around",
      value: `${formatInteger(Math.abs(diff))} pts. negative`,
      className: "text-danger",
      suffix: " in the next trading session.",
    };
  }

  return {
    text: "GIFT Nifty indicates that Nifty will open flat in the next trading session.",
    value: "",
    className: "",
    suffix: "",
  };
}

function formatInteger(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function parseApiDate(value) {
  if (!value) return null;
  const match = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i,
  );
  if (!match) return null;
  const [, month, day, year, rawHour, minute, second = "0", meridiem] = match;
  let hour = Number(rawHour);

  if (meridiem.toUpperCase() === "PM" && hour !== 12) hour += 12;
  if (meridiem.toUpperCase() === "AM" && hour === 12) hour = 0;

  // Trade times are IST; read them as IST whatever the server's time zone
  const pad = (value) => String(value).padStart(2, "0");
  const date = new Date(
    `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${minute}:${pad(second)}+05:30`,
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoDate(value) {
  return toJsonLdDate(parseApiDate(value));
}

function isWithinMarketHours() {
  const now = getIndiaTimeParts();
  return (
    now.weekday >= 1 &&
    now.weekday <= 5 &&
    now.hour >= 9 &&
    (now.hour < 15 || (now.hour === 15 && now.minute <= 30))
  );
}

function getIndiaTimeParts() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekdayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

  return {
    weekday: weekdayMap[map.weekday] ?? 1,
    hour: Number(map.hour),
    minute: Number(map.minute),
  };
}

function getFaqStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: sgxNiftyFaqItems.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

function getStructuredData(modifiedTime) {
  const primaryImageId = `${canonical}#primaryimage`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  // Same ids as the Organization and WebSite in the root layout's JSON-LD
  const websiteId = `${siteUrl}/#website`;
  const organizationId = `${siteUrl}/#organization`;
  const imageUrl = `${siteUrl}${shareImage.url}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical,
        url: canonical,
        name: title,
        isPartOf: { "@id": websiteId },
        primaryImageOfPage: {
          "@id": primaryImageId,
        },
        image: { "@id": primaryImageId },
        ...(modifiedTime ? { dateModified: modifiedTime } : {}),
        description,
        breadcrumb: {
          "@id": breadcrumbId,
        },
        publisher: { "@id": organizationId },
        inLanguage: "en-IN",
        potentialAction: [{ "@type": "ReadAction", target: [canonical] }],
      },
      {
        "@type": "Article",
        "@id": `${canonical}#article`,
        headline: title,
        description,
        url: canonical,
        image: { "@id": primaryImageId },
        ...(modifiedTime ? { dateModified: modifiedTime } : {}),
        author: { "@id": organizationId },
        publisher: { "@id": organizationId },
        mainEntityOfPage: { "@id": canonical },
        articleSection: "SGX Nifty Guide",
        inLanguage: "en-IN",
      },
      {
        "@type": "ImageObject",
        inLanguage: "en-IN",
        "@id": primaryImageId,
        url: imageUrl,
        contentUrl: imageUrl,
        width: shareImage.width,
        height: shareImage.height,
      },
      {
        // Matches the visible breadcrumb: Home > SGX Nifty
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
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
            name: "SGX Nifty Live",
            item: canonical,
          },
        ],
      },
      {
        // Merged with the layout's Organization (same @id); adds its social
        // profiles.
        "@type": "Organization",
        "@id": organizationId,
        name: "EquityPandit Media",
        url: siteUrl,
        sameAs: [
          "https://www.facebook.com/equitypandit",
          "https://twitter.com/equitypandit",
          "https://www.linkedin.com/company/equitypandit",
        ],
      },
    ],
  };
}
