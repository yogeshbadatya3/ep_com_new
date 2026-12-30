import { createRouteMetadata } from "../../route-metadata";
import MarketPrediction from "./prediction";
import { logoPath } from "../../../components/equity-pandit-logo";
import { getMarketPredictions } from "../../../lib/services/predictions";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from '../../../lib/seo-env.js';

export const revalidate = 0;

const PAGE_URL = `${siteUrl}/prediction`;
const HOME_URL = `${siteUrl}/`;
const PAGE_TITLE = "Indian Market Prediction Today | Nifty, Sensex & More";
const PRIMARY_IMAGE_URL = `${siteUrl}/images/brand/favicon-192x192.png`;
const LOGO_URL = `${siteUrl}${logoPath}`;

const pageDescription =
  "Get today's Indian market outlook with Nifty, Bank Nifty, FinNifty and Sensex trends, support, resistance and key levels.";
const routeMetadata = createRouteMetadata("/prediction");

export const metadata = {
  ...routeMetadata,
  // Keep this title concise and use it as-is without the layout brand suffix.
  title: { absolute: PAGE_TITLE },
  description: pageDescription,
  authors: [{ name: "EquityPandit Media" }],
  creator: "EquityPandit Media",
  publisher: "EquityPandit Media",
  category: "Finance",
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    // No trailing slash: /prediction/ redirects to /prediction
    canonical: "/prediction",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: PAGE_TITLE,
    description: pageDescription,
    url: PAGE_URL,
    siteName: "EquityPandit",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: PRIMARY_IMAGE_URL,
        width: 300,
        height: 177,
        alt: "Market Prediction - EquityPandit",
      },
    ],
  },
  twitter: {
    ...routeMetadata.twitter,
    title: PAGE_TITLE,
    description: pageDescription,
    images: [PRIMARY_IMAGE_URL],
  },
};

export default function PredictionPage() {
  const predictions = getMarketPredictions();

  const dateModified = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": PAGE_URL,
        url: PAGE_URL,
        name: PAGE_TITLE,
        isPartOf: { "@id": `${siteUrl}/#website` },
        primaryImageOfPage: { "@id": `${PAGE_URL}#primaryimage` },
        image: { "@id": `${PAGE_URL}#primaryimage` },
        thumbnailUrl: PRIMARY_IMAGE_URL,
        datePublished: "2018-05-10T12:33:26+00:00",
        dateModified,
        description: pageDescription,
        breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
        inLanguage: "en-IN",
        potentialAction: [{ "@type": "ReadAction", target: [PAGE_URL] }],
      },
      {
        "@type": "Article",
        "@id": `${PAGE_URL}#article`,
        headline: PAGE_TITLE,
        description: pageDescription,
        url: PAGE_URL,
        image: { "@id": `${PAGE_URL}#primaryimage` },
        datePublished: "2018-05-10T12:33:26+00:00",
        dateModified,
        inLanguage: "en-IN",
        mainEntityOfPage: { "@id": PAGE_URL },
        author: { "@id": `${siteUrl}/#organization` },
        publisher: { "@id": `${siteUrl}/#organization` },
        articleSection: "Indian Market Prediction",
      },
      {
        "@type": "ImageObject",
        inLanguage: "en-IN",
        "@id": `${PAGE_URL}#primaryimage`,
        url: PRIMARY_IMAGE_URL,
        contentUrl: PRIMARY_IMAGE_URL,
        width: 300,
        height: 177,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: HOME_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Market Prediction",
            item: PAGE_URL,
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: HOME_URL,
        name: "EquityPandit Media",
        description:
          "EquityPandit | Breaking News, NSE/BSE, Share Price, Nifty, Sensex Today",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: [
          {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${HOME_URL}?s={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
          },
        ],
        inLanguage: "en-IN",
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "EquityPandit Media",
        logo: {
          "@type": "ImageObject",
          inLanguage: "en-IN",
          "@id": `${siteUrl}/#/schema/logo/image/`,
          url: LOGO_URL,
          contentUrl: LOGO_URL,
          width: 235,
          height: 39,
          caption: "Equitypandit",
        },
        image: { "@id": `${siteUrl}/#/schema/logo/image/` },
      },
    ],
  };

  return (
    <main className="prediction-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <MarketPrediction predictions={predictions} />
    </main>
  );
}
