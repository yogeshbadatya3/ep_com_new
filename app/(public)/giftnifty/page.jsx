import { Suspense } from "react";
import { getRobots } from "../../../lib/seo-env";
import { siteUrl } from "../../../lib/routes";
import { toJsonLdDate } from "../../lib/utils/jsonld-date";
import { createRouteMetadata } from "../../route-metadata";
import {
  getGiftNiftyQuote,
  getNiftyFutureQuote,
} from "../../../lib/services/derivatives";
import GiftNiftyPageClient from "./gift-nifty-page-client";
import { giftNiftyFaqItems } from "./gift-nifty-faqs";
import { getMarketPredictions } from "../../../lib/services/predictions";
import { MarketPulseCard } from "../../../components/common/market-pulse-card";
import { EP_ORIGIN } from "../../../lib/server-api-config";
import { fetchEpJson } from "../../../lib/services/clients/ep-origin-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Same title and description as the live www.equitypandit.com/giftnifty/
// page. The title is used as is, without the layout's " | EquityPandit".
const title =
  "GIFT Nifty Live Price Today (SGX Nifty) | Chart & Updates";
const description =
  "Track GIFT Nifty live price, today's high and low, chart, and market cues for the next Nifty 50 session. Get updated data and analysis.";
// No trailing slash: /giftnifty/ redirects to /giftnifty (trailingSlash: false)
// and the sitemap lists /giftnifty.
const path = "/giftnifty";
const canonical = `${siteUrl}${path}`;
const shareImage = {
  url: "/images/markets/gift-nifty/gift-nifty-og.png",
  width: 1200,
  height: 630,
  alt: "GIFT Nifty Live Price - EquityPandit",
};
// Same ids as the Organization and WebSite in the root layout's JSON-LD
const websiteId = `${siteUrl}/#website`;
const organizationId = `${siteUrl}/#organization`;
const publishedTime = "2023-07-04T12:33:26+00:00";
const keywords = [
  "GIFT Nifty",
  "SGX Nifty",
  "GIFT Nifty live",
  "Nifty 50 futures",
  "NSE IX",
  "pre-market indicator",
];
const keywordText = keywords.join(", ");
const routeMetadata = createRouteMetadata("/giftnifty");

export const metadata = {
  ...routeMetadata,
  title: { absolute: title },
  description,
  keywords,
  authors: [{ name: "EquityPandit Research Desk" }],
  creator: "EquityPandit Research Desk",
  publisher: "EquityPandit Media",
  category: "Finance",
  robots: getRobots(),
  alternates: { ...routeMetadata.alternates, canonical: path },
  openGraph: {
    ...routeMetadata.openGraph,
    type: "website",
    locale: "en_IN",
    siteName: "EquityPandit",
    title,
    description,
    url: canonical,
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

export default function GiftNiftyPage() {
  // Each quote can render independently. Only the prediction needs both.
  const quotePromise = getGiftNiftyQuote(0);
  const futurePromise = getNiftyFutureQuote(0);
  const marketPredictionsPromise = getMarketPredictions(undefined, {
    symbols: ["NIFTY", "BANKNIFTY", "SENSEX"],
  }).catch(() => []);
  const predictionPromise = Promise.all([quotePromise, futurePromise]).then(
    ([gift, future]) =>
      gift && future
        ? generatePredictionMessage(Number(gift.Price), Number(future.LTP))
        : null,
  );
  const faqStructuredData = getFaqStructuredData();

  return (
    <>
      <Suspense fallback={null}>
        <QuoteStructuredData quotePromise={quotePromise} />
      </Suspense>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <GiftNiftyPageClient
        quotePromise={quotePromise}
        futurePromise={futurePromise}
        predictionPromise={predictionPromise}
        marketPredictionsPromise={marketPredictionsPromise}
        marketPulse={
          <Suspense fallback={<MarketPulseCard loading />}>
            <GiftNiftyMarketPulse />
          </Suspense>
        }
      />
    </>
  );
}

async function GiftNiftyMarketPulse() {
  const path = EP_ORIGIN.endsWith("/v1")
    ? "users/market-pulse"
    : "v1/users/market-pulse";
  const payload = await fetchEpJson(path, { timeoutMs: 5000 });
  const data = payload?.status && payload.data?.trend ? payload.data : null;

  return <MarketPulseCard data={data} />;
}

async function QuoteStructuredData({ quotePromise }) {
  const gift = await quotePromise;
  const structuredData = getStructuredData(toIsoDate(gift?.TradeTime));
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function generatePredictionMessage(giftPrice, niftyFuturePrice) {
  const diff = Math.floor(giftPrice - niftyFuturePrice);

  if (diff > 5) {
    return {
      text: "Current Gift Nifty levels indicate that Nifty will open around",
      value: `${diff} pts. positive`,
      className: "text-success",
      suffix: " in the next trading session.",
    };
  }

  if (diff < -5) {
    return {
      text: "Current Gift Nifty levels indicate that Nifty will open around",
      value: `${Math.abs(diff)} pts. negative`,
      className: "text-danger",
      suffix: " in the next trading session.",
    };
  }

  return {
    text: "Current Gift Nifty levels indicate that Nifty will open flat in the next trading session.",
    value: "",
    className: "",
    suffix: "",
  };
}

function getStructuredData(modifiedTime) {
  const lastReviewed = modifiedTime.slice(0, 10);
  const primaryImageId = `${canonical}#primaryimage`;
  const imageUrl = `${siteUrl}${shareImage.url}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        // A live quote page, not a news story, so a WebPage and no
        // NewsArticle.
        "@type": "WebPage",
        "@id": canonical,
        url: canonical,
        name: title,
        isPartOf: { "@id": websiteId },
        description,
        datePublished: publishedTime,
        dateModified: modifiedTime,
        lastReviewed,
        breadcrumb: { "@id": `${canonical}#breadcrumb` },
        primaryImageOfPage: { "@id": primaryImageId },
        image: { "@id": primaryImageId },
        author: { "@id": organizationId },
        publisher: { "@id": organizationId },
        inLanguage: "en-IN",
        keywords: keywordText,
        potentialAction: [{ "@type": "ReadAction", target: [canonical] }],
      },
      {
        "@type": "Article",
        "@id": `${canonical}#article`,
        headline: title,
        description,
        url: canonical,
        image: { "@id": primaryImageId },
        datePublished: publishedTime,
        dateModified: modifiedTime,
        author: { "@id": organizationId },
        publisher: { "@id": organizationId },
        mainEntityOfPage: { "@id": canonical },
        articleSection: "GIFT Nifty Market Updates",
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
        // Matches the visible breadcrumb: Home > GIFT Nifty
        "@type": "BreadcrumbList",
        "@id": `${canonical}#breadcrumb`,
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
            name: "GIFT Nifty Live",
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
        image: `${siteUrl}/images/brand/favicon-192x192.png`,
        sameAs: [
          "https://www.facebook.com/equitypandit",
          "https://twitter.com/equitypandit",
          "https://www.linkedin.com/company/equitypandit",
        ],
      },
    ],
  };
}

function getFaqStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: giftNiftyFaqItems.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

function toIsoDate(value) {
  return toJsonLdDate(parseApiDate(value) || new Date("2026-08-04T06:03:00Z"));
}

function parseApiDate(value) {
  if (!value) return null;
  const match = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i,
  );

  if (match) {
    const [, month, day, year, hour, minute, second = "00", meridiem] = match;
    const hour24 =
      meridiem.toUpperCase() === "PM"
        ? (Number(hour) % 12) + 12
        : Number(hour) % 12;
    const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${String(hour24).padStart(2, "0")}:${minute}:${second}+05:30`;
    const parsed = new Date(iso);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
