import { createRouteMetadata } from "../../route-metadata";
import { AboutUs } from "./about-us";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env";

export const revalidate = 0;

const pageDescription =
  "Learn about EquityPandit, our stock market research, market data, analysis, tools, and mission to help investors make informed decisions.";
const pageUrl = `${siteUrl}/about-us`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "EquityPandit Media";
const routeMetadata = createRouteMetadata("/about-us");

export const metadata = {
  ...routeMetadata,
  description: pageDescription,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/about-us",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    description: pageDescription,
    url: pageUrl,
    locale: "en_IN",
    images: [{ url: pageImage, width: 192, height: 192, alt: routeMetadata.openGraph.title }],
  },
  twitter: {
    ...routeMetadata.twitter,
    description: pageDescription,
    images: [pageImage],
  },
};

export default function AboutUsPage() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: "About Us",
      description: pageDescription,
      inLanguage: "en-IN",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "EquityPandit",
        url: siteUrl,
      },
      about: {
        "@id": `${siteUrl}/#organization`,
      },
      mainEntity: {
        "@id": `${siteUrl}/#organization`,
      },
      breadcrumb: {
        "@id": `${pageUrl}#breadcrumb`,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: "About Us - EquityPandit",
      description: pageDescription,
      url: pageUrl,
      image: pageImage,
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "About EquityPandit",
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
          name: "About Us",
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: publisherName,
      url: siteUrl,
      email: "info@equitypandit.com",
      telephone: "+91-8000816688",
      address: {
        "@type": "PostalAddress",
        streetAddress: "A-488, Vidhyut Nagar, Ajmer Road",
        addressLocality: "Jaipur",
        addressRegion: "Rajasthan",
        postalCode: "302019",
        addressCountry: "IN",
      },
    },
  ];

  return (
    <main className="about-us-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <AboutUs />
    </main>
  );
}
