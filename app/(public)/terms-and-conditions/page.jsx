import { createRouteMetadata } from "../../route-metadata";
import { TermsAndConditions } from "./terms-and-conditions";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env.js";

const pageUrl = `${siteUrl}/terms-and-conditions`;
const pageTitle = "Terms and Conditions";
const pageDescription =
  "Read EquityPandit's terms and conditions for using market research, stock data, screeners, news and website services.";

export const metadata = {
  ...createRouteMetadata("/terms-and-conditions"),
  // Same title as the live www.equitypandit.com page: "<name> - EquityPandit"
  title: { absolute: `${pageTitle} - EquityPandit` },
  description: pageDescription,
  keywords: [
    "EquityPandit terms and conditions",
    "website terms",
    "stock market research terms",
    "terms of use",
    "terms of service",
    "EquityPandit usage policy",
    "user agreement",
  ],
  robots: getRobots(),
  alternates: {
    canonical: "/terms-and-conditions",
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


export default function TermsAndConditionsPage() {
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
      articleSection: "Terms and Conditions",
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
          name: "Terms and Conditions",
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
      <main className="terms-page">
        <TermsAndConditions />
      </main>
    </>
  );
}
