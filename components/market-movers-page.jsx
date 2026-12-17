import { MarketMoversClientPage } from "./market-movers-client-page";
import { getMarketMoverData } from "../lib/services/screeners";
import { getMarketMoverContent } from "../lib/market-mover-content";
import { getMetaDescription, normalizeMarketMoverRow } from "../lib/market-movers";
import { siteUrl } from "../lib/routes";

export function MarketMoversPage({ slug, config, searchParams = {}, currentPage = 1, pagePath }) {
  const exchange = searchParams.exchange === "bse" ? "bse" : "nse";
  const period = ["today", "week", "month"].includes(searchParams.period)
    ? searchParams.period
    : "today";
  const perPage = [25, 50, 100].includes(Number(searchParams.perPage))
    ? Number(searchParams.perPage)
    : 25;
  // Keep all rows for client sorting and pagination, but only send the fields
  // the table needs. Suspense lets the heading render while the feed is pending.
  const data = getMarketMoverData(slug, exchange, period).then((rows) =>
    rows.map((row) => normalizeMarketMoverRow(row, slug)),
  );
  const content = getMarketMoverContent(slug);
  const faqStructuredData = content?.faqs?.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer
      }
    }))
  } : null;
  // Same URLs as the canonical: this site, no trailing slash
  const pageUrl = `${siteUrl}/screener/${slug}`;
  // The live pages have a WebPage with the page's <title> and description.
  // /screener/<slug>/page/<n> passes pagePath, so its WebPage matches that
  // page's canonical and title.
  const webPageUrl = pagePath ? `${siteUrl}${pagePath}` : pageUrl;
  const webPageStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${webPageUrl}#webpage`,
    url: webPageUrl,
    name: pagePath
      ? `${config.metaTitle} - Page ${currentPage}`
      : config.metaTitle,
    description: pagePath
      ? `${getMetaDescription(config)} Page ${currentPage}.`
      : getMetaDescription(config),
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#organization` }
  };
  const breadcrumbStructuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Screener", item: `${siteUrl}/screener` },
      { "@type": "ListItem", position: 3, name: config.heading, item: pageUrl }
    ]
  };

  return (
    <>
      {faqStructuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c") }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageStructuredData).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData).replace(/</g, "\\u003c") }}
      />
      <MarketMoversClientPage
        key={`${slug}-${exchange}-${period}`}
        slug={slug}
        config={{ heading: config.heading, description: config.description, filters: config.filters }}
        content={content}
        initialData={data}
        initialExchange={exchange}
        initialPeriod={period}
        initialPage={currentPage}
        initialPerPage={perPage}
      />
    </>
  );
}
