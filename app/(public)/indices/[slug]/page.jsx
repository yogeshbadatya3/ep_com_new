import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import { getRobots } from "../../../../lib/seo-env";
import { createRouteMetadata } from "../../../route-metadata";
import ConstituentsTable from "./constituents-table";
import IndexFaqs from "./index-faqs";
import StockPerformanceChart from "../../../../components/StockPerformanceChart";
import {
  getIndianIndices,
  getIndexChartData,
  getIndexConstituents,
} from "../../../../lib/services/indices";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Route-specific search copy, also reused by the CollectionPage JSON-LD below.
const liveIndexSeo = {
  "bse-sensex": {
    title: "Sensex Stocks: Companies, Weightage & Live Prices",
    description:
      "Browse Sensex companies with live prices, index weightage, market cap, sectors, and 52-week highs and lows.",
  },
  "nifty-50": {
    title: "Nifty 50 Stocks: Companies, Weightage & Live Prices",
    description:
      "Browse Nifty 50 companies with live prices, index weightage, market cap, sectors, and 52-week highs and lows.",
  },
  "nifty-bank": {
    title: "Bank Nifty Stocks: Companies, Weightage & Live Prices",
    description:
      "Browse Bank Nifty companies with live prices, index weightage, market cap, sectors, and 52-week highs and lows.",
  },
  "nifty-100": {
    title: "Nifty 100 Stocks & Companies | Weightage & Live Prices",
    description:
      "Explore Nifty 100 constituents with live prices, index weightage, market cap, sectors, and 52-week ranges.",
  },
  "nifty-500": {
    title: "Nifty 500 Stocks & Companies | Weightage & Live Prices",
    description:
      "Explore Nifty 500 constituents with live prices, index weightage, market cap, sectors, and 52-week ranges.",
  },
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const name = fromSlug(slug);
  const liveSeo = liveIndexSeo[slug];
  // Live titles have no brand; ours get " | EquityPandit"
  const title = liveSeo?.title ?? `${name} Companies and Stocks List`;
  const fullTitle = liveSeo ? title : `${title} | EquityPandit`;
  const description = liveSeo?.description ??
    `View ${name} constituent stocks, weightage, live price, change, 52-week range and market capitalisation.`;
  const routeMetadata = createRouteMetadata(`/indices/${slug}`);

  return {
    ...routeMetadata,
    title: liveSeo ? { absolute: title } : title,
    description,
    keywords: [
      `${name} index`,
      `${name} stocks`,
      `${name} companies`,
      `${name} constituents`,
    ],
    robots: getRobots(),
    alternates: {
      ...routeMetadata.alternates,
      canonical: `/indices/${slug}`,
    },
    openGraph: {
      ...routeMetadata.openGraph,
      title: fullTitle,
      description,
      url: `${siteUrl}/indices/${slug}`,
      siteName: "EquityPandit",
      type: "website",
    },
    twitter: {
      ...routeMetadata.twitter,
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}

export default async function IndexDetailPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const index = await resolveIndex(slug);

  if (!index?.coCode) notFound();

  const requestedPage = Math.max(Number.parseInt(query?.page, 10) || 1, 1);
  const requestedPerPage = [25, 50, 100].includes(Number(query?.perPage))
    ? Number(query?.perPage)
    : 25;

  // The price and chart can render as soon as the index is known.
  const hasConstituents =
    index.name.trim().toLowerCase() !== "india vix";
  const constituents = hasConstituents
    ? getIndexConstituents({
        coCode: index.coCode,
        currentPage: requestedPage,
        perPage: requestedPerPage,
      })
    : null;
  const prices = getIndexChartData({
    coCode: index.coCode,
    exchange: index.exchange || "nse",
    days: 22,
  });

  return (
    <main id="main-content" className="route-main bg-white">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout market-movers-page">
          <div className="col-xl-12">
            <Breadcrumbs breadcrumbs={getBreadcrumbs(`/indices/${slug}`)} />

            <section className="mb-3">
              <div className="row g-3 align-items-center mb-3">
                <div className="col-12 col-xl-auto">
                  <h1 className="fs-3 fw-bold lh-sm mb-1 text-body-emphasis">
                    {index.name} Today
                  </h1>
                  <div className="d-flex flex-wrap align-items-baseline gap-2">
                    <strong className="fs-4 text-body-emphasis">
                      {formatNumber(index.last)}
                    </strong>
                    <span
                      className={`fw-semibold ${changeClass(index.change)}`}
                    >
                      {formatSigned(index.change)} (
                      {formatSigned(index.percent)}%)
                    </span>
                  </div>
                  <p className="small d-flex align-items-center gap-1 mt-1 mb-0 text-muted">
                    <small>
                      Last Updated At: {formatDate(index.updatedAt)}
                    </small>
                  </p>
                </div>
                <div className="col-12 col-xl min-w-0">
                  <HomeAdBanner format="leaderboard" placement="header" />
                </div>
              </div>
              <div className="border p-2 rounded-0">
                <StockPerformanceChart
                  coCode={index.coCode}
                  exchange={index.exchange?.toLowerCase() || "nse"}
                  companySymbol={index.name}
                />
              </div>
            </section>
            <Suspense fallback={<PriceHistorySection loading />}>
              <IndexPriceHistory prices={prices} />
            </Suspense>
            <div className="mb-4">
              <HomeAdBanner format="leaderboard" />
            </div>
            {hasConstituents ? (
              <Suspense fallback={<ConstituentsPlaceholder />}>
                <IndexConstituents
                  constituents={constituents}
                  index={index}
                  slug={slug}
                  page={requestedPage}
                  requestedPerPage={requestedPerPage}
                />
              </Suspense>
            ) : null}
            <HomeAdBanner format="billboard" placement="footer" />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function ConstituentsPlaceholder() {
  return (
    <div
      role="status"
      className="text-body-tertiary"
      style={{ minHeight: "70vh" }}
    >
      <span className="visually-hidden">Loading constituent stocks...</span>
      <div aria-hidden="true">
        <span className="placeholder col-4 mb-3" />
        {Array.from({ length: 8 }, (_, row) => (
          <div
            key={row}
            className="d-flex justify-content-between border-bottom py-4"
          >
            <span className="placeholder col-3" />
            <span className="placeholder col-2" />
            <span className="placeholder col-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

async function IndexConstituents({
  constituents,
  index,
  slug,
  page,
  requestedPerPage,
}) {
  const { rows, meta } = await constituents;
  // Send only the table fields to the browser, without the raw provider rows.
  const finalRows = rows.map((stock) => ({
    id: stock.id,
    coCode: stock.coCode,
    name: stock.name,
    symbol: stock.symbol,
    price: stock.price,
    change: stock.change,
    percent: stock.percent,
    high52: stock.high52,
    low52: stock.low52,
    marketCap: stock.marketCap,
    weightage: stock.weightage,
    sector: stock.sector,
  }));
  const canonicalUrl = `${siteUrl}/indices/${slug}`;
  const description = liveIndexSeo[slug]?.description ??
    `View ${index.name} constituent stocks, weightage, live price, change, 52-week range and market capitalisation.`;
  const faqs = createIndexFaqs(index, meta.totalRecords);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    title:
      liveIndexSeo[slug]?.title ?? `${index.name} Companies and Stocks List`,
    description,
    inLanguage: "en-IN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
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
          name: "Indices",
          item: `${siteUrl}/indices`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: index.name,
          item: canonicalUrl,
        },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      "@id": `${canonicalUrl}#itemlist`,
      name: `${index.name} Constituent Stocks`,
      description: `Constituent stocks of the ${index.name} index with live prices, daily changes, 52-week highs and lows, market capitalisation and sector information.`,
      numberOfItems: meta.totalRecords,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: finalRows.map((stock, position) => ({
        "@type": "ListItem",
        position: (page - 1) * requestedPerPage + position + 1,
        name: stock.name,
        ...(stock.symbol
          ? {
              url: `${siteUrl}/share-price/${toSlug(stock.symbol)}`,
            }
          : {}),
      })),
    },
  };
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      {rows.length ? (
        <ConstituentsTable
          rows={finalRows}
          currentPage={page}
          totalPages={meta.totalPages}
          totalRecords={meta.totalRecords}
          slug={slug}
          perPage={requestedPerPage}
          indexName={index.name}
        />
      ) : null}
      <IndexFaqs faqs={faqs} />
    </>
  );
}

function createIndexFaqs(index, totalRecords) {
  const indexName = index.name;
  const indexValue = Number.isFinite(index.last)
    ? `₹${formatNumber(index.last)}`
    : null;
  const changeValue = Number.isFinite(index.change)
    ? formatSigned(index.change)
    : null;
  const percentValue = Number.isFinite(index.percent)
    ? formatSigned(index.percent)
    : null;
  const updatedAt = formatDate(index.updatedAt);
  const constituentCount = Number(totalRecords) || 0;

  return [
    {
      question: `What is ${indexName}?`,
      answer: `${indexName} is a stock market index${index.exchange ? ` on ${index.exchange.toUpperCase()}` : ""} that tracks the performance of ${constituentCount} constituent ${constituentCount === 1 ? "stock" : "stocks"}.`,
    },
    {
      question: `What is the current value (CMP) of the ${indexName} today?`,
      answer: indexValue
        ? `As of ${updatedAt}, the ${indexName} is at ${indexValue}${
            changeValue && percentValue
              ? `, changing ${changeValue} (${percentValue}%) for the day`
              : ""
          }.`
        : `The latest value for the ${indexName} is currently unavailable.`,
    },
    {
      question: `Where can I view the stocks included in ${indexName}?`,
      answer: `The constituent stocks of ${indexName} are listed in the stocks table on this page. Use the page controls to browse additional constituents and select a stock to view its share-price details.`,
    },
    {
      question: `How is the daily change in ${indexName} calculated?`,
      answer: `The daily change in ${indexName} is the difference between its current value and its previous closing value. The percentage change is this difference divided by the previous closing value, multiplied by 100. A positive change indicates a rise, while a negative change indicates a fall.`,
    },
    {
      question: `How many stocks are included in ${indexName}?`,
      answer: `The ${indexName} currently has ${constituentCount} constituent ${constituentCount === 1 ? "stock" : "stocks"}. The list is paginated; use the page controls to view additional constituents.`,
    },
  ];
}

async function IndexPriceHistory({ prices }) {
  const points = await prices;
  if (!points.length) return null;

  const history = points
    .slice()
    .sort((a, b) => new Date(a.date).valueOf() - new Date(b.date).valueOf())
    .map((point, index, sortedPoints) => {
      const price = Number(point.price);
      const previousPrice = Number(sortedPoints[index - 1]?.price);
      const percent =
        index > 0 && Number.isFinite(previousPrice) && previousPrice !== 0
          ? ((price - previousPrice) / previousPrice) * 100
          : null;

      return { ...point, price, percent };
    })
    .reverse();

  return (
    <PriceHistorySection>
      <div className="table-responsive overflow-y-hidden position-relative">
        <table className="table table-borderless table-sm small mb-0">
          <caption className="visually-hidden">
            One month daily index closing prices
          </caption>
          <tbody>
            <tr>
              {history.map((point) => (
                <td
                  className={`px-3 py-2 text-center text-nowrap text-white ${
                    point.percent > 0
                      ? "bg-success"
                      : point.percent < 0
                        ? "bg-danger"
                        : "bg-secondary"
                  }`}
                  key={`${point.date}-${point.price}`}
                >
                  <span className="d-block fw-semibold mb-1">
                    {formatShortDate(point.date)}
                  </span>
                  <strong className="d-block text-white">
                    {formatNumber(point.price)}
                  </strong>
                  <span className="d-block fw-semibold mt-1">
                    {point.percent === null
                      ? "—"
                      : `(${point.percent > 0 ? "+" : ""}${point.percent.toFixed(2)}%)`}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </PriceHistorySection>
  );
}

function PriceHistorySection({ loading = false, children }) {
  return (
    <section className="mb-4">
      <div className="d-flex align-items-center justify-content-between py-3 border-bottom">
        <h2 className="h6 fw-bold mb-0 text-body-emphasis">
          1 Month Price History
        </h2>
        <small className="text-secondary">Daily close</small>
      </div>
      {loading ? (
        <div role="status" className="table-responsive small">
          <span className="visually-hidden">Loading price history...</span>
          {/* Reserve the three price lines, cell spacing and horizontal scrollbar. */}
          <div
            className="bg-body-tertiary"
            style={{ height: "calc(3lh + 1.5rem)", minWidth: "132rem" }}
          />
        </div>
      ) : (
        children
      )}
    </section>
  );
}

async function resolveIndex(slug) {
  const indices = await getIndianIndices();
  const normalizedSlug = toSlug(slug);

  return indices.find((index) => toSlug(index.name) === normalizedSlug) || null;
}

function toSlug(value) {
  return String(value || "index")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function fromSlug(value) {
  return String(value || "Index")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const priceFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatNumber(value) {
  return Number.isFinite(value) ? priceFormatter.format(value) : "—";
}

function formatSigned(value) {
  return Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${formatNumber(value)}`
    : "—";
}

function changeClass(value) {
  return value > 0
    ? "text-success"
    : value < 0
      ? "text-danger"
      : "text-secondary";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(String(value).replace(" ", "T") + "+05:30");
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      }).format(date);
}

const shortDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  timeZone: "Asia/Kolkata",
});

function formatShortDate(value) {
  const date = new Date(String(value).replace(" ", "T") + "+05:30");
  return Number.isNaN(date.getTime())
    ? value
    : shortDateFormatter.format(date);
}
