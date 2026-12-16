import { createRouteMetadata } from "../../route-metadata";
import { resolveRoute, routeToSlug, siteUrl } from "../../../lib/routes";
import { notFound } from "next/navigation";
import AskTheAnalyst from "./ask-the-analyst";

export const metadata = createRouteMetadata("/ask-the-analyst");

export default function AskTheAnalystPage() {
  const route = resolveRoute(routeToSlug("/ask-the-analyst"));

  if (!route) {
    notFound();
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: route.metaTitle ?? route.title,
    description: route.metaDescription ?? route.description,
    url: `${siteUrl}${route.canonicalPath}`,
    isPartOf: { "@type": "WebSite", name: "EquityPandit", url: siteUrl },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: route.title,
          item: `${siteUrl}${route.canonicalPath}`,
        },
      ],
    },
  };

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
