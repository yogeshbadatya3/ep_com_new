import { createRouteMetadata } from "../../route-metadata";
import { ContactUs } from "./contact-us";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env";

export const revalidate = 0;

const pageDescription =
  "Contact EquityPandit for stock market research, customer support, partnerships, and general enquiries by phone or email.";
const pageUrl = `${siteUrl}/contact-us`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "EquityPandit Media";
const routeMetadata = createRouteMetadata("/contact-us");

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
    canonical: "/contact-us",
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

export default function ContactUsPage() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: "Contact Us",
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
      headline: "Contact Us - EquityPandit",
      description: pageDescription,
      url: pageUrl,
      image: pageImage,
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "Contact EquityPandit",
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
          name: "Contact Us",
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
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "Customer Support",
        email: "info@equitypandit.com",
        availableLanguage: ["English", "Hindi"],
      },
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
    <main className="contact-us-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <ContactUs />
    </main>
  );
}
