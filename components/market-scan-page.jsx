import { MarketScanClientPage } from "./market-scan-client-page";
import { marketScanPages, scanDurations } from "../lib/market-scan-pages";
import { getMarketScanContent } from "../lib/market-scan-content";
import {
  extractMarketScanRows,
  getMarketScanPayload,
  normalizeMarketScan,
} from "../lib/services/screeners";
import { siteUrl } from "../lib/routes";
import { getRobots } from "../lib/seo-env";

const PAGE_ROWS = 100;

// The scan's rows and the API's last-updated time
async function getScan(config, duration) {
  try {
    const payload = await getMarketScanPayload(config.scan, {
      ...config.params,
      ...(config.withDuration ? { duration } : {}),
      perPage: PAGE_ROWS,
      currentPage: 1,
    });
    const rawRows = extractMarketScanRows(payload);
    // Rating scans have no meta, so fall back to the newest row timestamp
    const updatedAt =
      payload?.data?.meta?.lastUpdatedAt ||
      rawRows
        .map((row) => row?.updatedAt || row?.updateTime || row?.createdAt)
        .filter(Boolean)
        .sort()
        .pop() ||
      null;

    const rows = rawRows
      .map((row) => {
        const stock = normalizeMarketScan(row);
        if (!stock) return null;
        // Shaped like the screener table's rows
        return {
          key: stock.coCode || stock.id,
          symbol: stock.symbol,
          name: stock.name,
          coCode: stock.coCode,
          price: stock.price,
          change: stock.change,
          changePercent: stock.percent,
          open: stock.open,
          high: stock.high,
          low: stock.low,
          previousClose: stock.previousClose,
          weekHigh: stock.weekHigh,
          weekLow: stock.weekLow,
        };
      })
      .filter(Boolean);
    return { rows, updatedAt };
  } catch {
    return { rows: [], updatedAt: null };
  }
}

export function marketScanMetadata(slug) {
  const config = marketScanPages[slug];
  const path = `/screener/${slug}`;
  return {
    title: config.title,
    description: config.description,
    keywords: config.keywords,
    robots: getRobots(),
    alternates: { canonical: path },
    openGraph: {
      title: `${config.title} | EquityPandit`,
      description: config.description,
      url: `${siteUrl}${path}`,
      siteName: "EquityPandit",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${config.title} | EquityPandit`,
      description: config.description,
    },
  };
}

export function MarketScanPage({ slug, config, searchParams = {} }) {
  const duration = scanDurations.some(([value]) => value === searchParams.duration)
    ? searchParams.duration
    : scanDurations[0][0];
  const perPage = [25, 50, 100].includes(Number(searchParams.perPage))
    ? Number(searchParams.perPage)
    : 25;
  const scan = getScan(config, duration);
  const content = getMarketScanContent(slug);
  const faqStructuredData = content?.faqs?.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  } : null;
  const pageUrl = `${siteUrl}/screener/${slug}`;
  const webPageStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: `${config.title} | EquityPandit`,
    description: config.description,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#organization` },
  };
  const breadcrumbStructuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "Screener", item: `${siteUrl}/screener` },
      { "@type": "ListItem", position: 3, name: config.heading, item: pageUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageStructuredData).replace(/</g, "\\u003c") }}
      />
      {faqStructuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c") }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData).replace(/</g, "\\u003c") }}
      />
      <MarketScanClientPage
        slug={slug}
        config={{
          heading: config.heading,
          title: config.title,
          description: config.description,
          withDuration: config.withDuration,
          group: config.group,
          locked: config.locked,
        }}
        scan={scan}
        content={content}
        duration={duration}
        initialPage={Math.max(1, Number(searchParams.page) || 1)}
        initialPerPage={perPage}
      />
    </>
  );
}
