import { createRouteMetadata } from "../../route-metadata";
import { Disclaimer } from "./disclaimer";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env.js";

const pageUrl = `${siteUrl}/disclaimer`;
const pageTitle = "Disclaimer";
const pageDescription =
  "Read EquityPandit's disclaimer for stock market research, investment information, trading data and website content.";

export const metadata = {
  ...createRouteMetadata("/disclaimer"),
  // Same title as the live www.equitypandit.com page: "<name> - EquityPandit"
  title: { absolute: `${pageTitle} - EquityPandit` },
  description: pageDescription,
  keywords: [
    "EquityPandit disclaimer",
    "stock market disclaimer",
    "investment research disclaimer",
    "financial advice disclaimer",
    "trading information disclaimer",
    "market research disclaimer",
    "investment risk disclaimer",
  ],
  robots: getRobots(),
  alternates: {
    canonical: "/disclaimer",
  },
  openGraph: {
    title: `${pageTitle} - EquityPandit`,
    description: pageDescription,
    url: pageUrl,
    siteName: "EquityPandit",
    type: "website",
    images: [`${siteUrl}/images/brand/favicon-192x192.png`],
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} - EquityPandit`,
    description: pageDescription,
    images: [`${siteUrl}/images/brand/favicon-192x192.png`],
  },
};


export default function DisclaimerPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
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
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: `${pageTitle} - EquityPandit`,
      description: pageDescription,
      url: pageUrl,
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "Disclaimer",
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
          name: "Disclaimer",
          item: pageUrl,
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <main className="disclaimer-page">
        <Disclaimer />
      </main>
    </>
  );
}
