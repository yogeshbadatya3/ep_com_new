import { createRouteMetadata } from "../../route-metadata";
import { PrivacyPolicy } from "./privacy-policy";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env.js";

const pageUrl = `${siteUrl}/privacy-policy`;
const pageTitle = "Privacy Policy";
const pageDescription =
  "Read EquityPandit's privacy policy to understand how user information, cookies and website data are collected and handled.";

export const metadata = {
  ...createRouteMetadata("/privacy-policy"),
  // Same title as the live www.equitypandit.com page: "<name> - EquityPandit"
  title: { absolute: `${pageTitle} - EquityPandit` },
  description: pageDescription,
  keywords: [
    "EquityPandit privacy policy",
    "privacy policy",
    "website data privacy",
    "user data protection",
    "cookies policy",
    "data collection policy",
    "EquityPandit data handling",
  ],
  robots: getRobots(),
  alternates: {
    canonical: "/privacy-policy",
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


export default function PrivacyPolicyPage() {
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
      articleSection: "Privacy Policy",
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
          name: "Privacy Policy",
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
      <main className="privacy-policy-page">
        <PrivacyPolicy />
      </main>
    </>
  );
}
