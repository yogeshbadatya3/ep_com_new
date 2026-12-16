// app/stockfact/page.jsx
import { createRouteMetadata } from "../../route-metadata";
import { StockFact } from "./stockfact";
import { getRobots } from '../../../lib/seo-env.js';
import { siteUrl } from "../../../lib/routes";
import {
  getMarketMoverData,
  normalizeMover,
} from "../../../lib/services/screeners";

export const metadata = createRouteMetadata("/stockfact");

export const revalidate = 0;

// The live page has no JSON-LD, so this page has its own WebPage and
// breadcrumb
const pageUrl = `${siteUrl}/stockfact`;
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${pageUrl}#webpage`,
  url: pageUrl,
  name: metadata.openGraph.title,
  description: metadata.description,
  inLanguage: "en-IN",
  isPartOf: { "@id": `${siteUrl}/#website` },
  publisher: { "@id": `${siteUrl}/#organization` },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "StockFact", item: pageUrl },
    ],
  },
};

export default async function StockFactPage() {
  const rawRows = await getMarketMoverData(
    "most-active-stock",
    "nse",
    "today",
    {
      limit: 5,
    },
  );

  const popularStocks = rawRows
    .map(normalizeMover)
    .filter(Boolean)
    .filter((stock) => stock.symbol)
    .slice(0, 5)
    .map((stock) => ({
      label: stock.symbol,
      symbol: stock.symbol,
    }));

  return (
    <main className="stockfact-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <StockFact popularStocks={popularStocks} />
    </main>
  );
}
