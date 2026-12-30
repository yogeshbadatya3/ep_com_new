import { createRouteMetadata } from "../../route-metadata";
import { resolveRoute, routeToSlug, siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env";
import { notFound } from "next/navigation";
import AskTheAnalyst from "./ask-the-analyst";

const pageUrl = `${siteUrl}/ask-the-analyst`;
const pageTitle = "Ask The Analyst - EquityPandit";
const pageDescription =
  "Ask about any stock and get instant expert answers with EquityPandit. Get real-time stock analysis, market insights, and equity research to make smarter investment decisions.";
const pageImage = `${siteUrl}/images/ask-the-analyst/ask1.webp`;
const routeMetadata = createRouteMetadata("/ask-the-analyst");

export const metadata = {
  ...routeMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  authors: [{ name: "EquityPandit Media" }],
  creator: "EquityPandit Media",
  publisher: "EquityPandit Media",
  category: "Finance",
  robots: getRobots({ noIndex: true }),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/ask-the-analyst",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    locale: "en_IN",
    images: [{ url: pageImage, alt: "Ask The Analyst by EquityPandit" }],
  },
  twitter: {
    ...routeMetadata.twitter,
    title: pageTitle,
    description: pageDescription,
    images: [pageImage],
  },
};

export default function AskTheAnalystPage() {
  const route = resolveRoute(routeToSlug("/ask-the-analyst"));

  if (!route) {
    notFound();
  }

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      name: pageTitle,
      description: pageDescription,
      url: pageUrl,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      mainEntity: { "@id": `${pageUrl}#article` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: pageTitle,
      description: pageDescription,
      url: pageUrl,
      image: {
        "@type": "ImageObject",
        url: pageImage,
        caption: "Ask The Analyst by EquityPandit",
      },
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "Stock Market Analysis",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: "Ask The Analyst",
          item: pageUrl,
        },
      ],
    },
  ];

  return (
    <main id="main-content" className="ask-the-analyst-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <AskTheAnalyst />
    </main>
  );
}
