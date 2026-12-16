import Link from "next/link";
import { notFound } from "next/navigation";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import { getSeoKeywords } from "../../../../lib/seo-keywords";
import { getRobots } from "../../../../lib/seo-env";
import { createRouteMetadata } from "../../../route-metadata";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import ConstituentsTable from "./constituents-table";
import IndexFaqs from "./index-faqs";
import StockPerformanceChart from "../../../../components/StockPerformanceChart";
import {
  // getExploreIndices,
  getIndianIndices,
  getIndexChartData,
  getIndexConstituents,
} from "../../../../lib/services/indices";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// <title> and description of the matching live www.equitypandit.com pages,
// the index company lists (/list/nifty-50-companies, /list/sensex-companies
// and so on): like this page, they show the index's stocks and weightage.
// Nifty 100 and Nifty 500 have no live description, so they keep ours.
const liveIndexSeo = {
  "bse-sensex": {
    title: "Sensex Stocks List & Weightage - EquityPandit",
    description:
      "Sensex stocks- list of Sensex companies and their weightage. Analyze the current market price, market cap, 52-week high/low, ROE, P/E, P/B ratios & EBITDA.",
  },
  "nifty-50": {
    title:
      "Nifty 50 Companies, List of Nifty 50 Stocks, Weightage of Nifty 50 Stocks",
    description:
      "Nifty 50 companies latest list with live share price, PE ratio, Market Cap, ROE, EBITDA, 52 week high/low and their weightage in Nifty 50",
  },
  "nifty-bank": {
    title:
      "Bank Nifty Companies, List of Bank Nifty Stocks, Weightage of Bank Nifty Stocks",
    description:
      "Bank Nifty companies latest list with live share price, PE ratio, Market Cap, ROE, EBITDA, 52 week high/low and their weightage in Bank Nifty",
  },
  "nifty-100": {
    title:
      "Nifty 100 Companies, List of Nifty 100 Stocks, Weightage of Nifty 100 Stocks",
  },
  "nifty-500": {
    title:
      "Nifty 500 Companies, List of Nifty 500 Stocks, Weightage of Nifty 500 Stocks",
  },
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const name = fromSlug(slug);
  const liveSeo = liveIndexSeo[slug];
  // Live titles have no brand; ours get " | EquityPandit"
  const title = liveSeo?.title ?? `${name} Companies and Stocks List`;
  const fullTitle = liveSeo ? title : `${title} | EquityPandit`;
  const description =
    liveSeo?.description ??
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
  const [{ rows, meta }, oneMonthPrices] = await Promise.all([
    getIndexConstituents({
      coCode: index.coCode,
      currentPage: requestedPage,
      perPage: requestedPerPage,
    }),
    getIndexChartData({
      coCode: index.coCode,
      exchange: index.exchange || "nse",
      days: 22,
    }),
  ]);
  const finalRows = rows.map((stock) => ({
    ...stock,
    exchange: stock.exchange || index.exchange || "nse",
  }));
  const page = requestedPage;
  const canonicalUrl = `${siteUrl}/indices/${slug}`;
  const description =
    liveIndexSeo[slug]?.description ??
    `View ${index.name} constituent stocks, weightage, live price, change, 52-week range and market capitalisation.`;
  const faqs = createIndexFaqs(index, meta.totalRecords);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name:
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
    <main id="main-content" className="route-main bg-white">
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
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout market-movers-page">
          <div className="col-xl-12">
            <Breadcrumbs breadcrumbs={getBreadcrumbs(`/indices/${slug}`)} />

            <section className="mb-3">
              <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3">
                <div>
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
              </div>
              <div className="border p-2 rounded-0">
                <StockPerformanceChart
                  coCode={index.coCode}
                  exchange={index.exchange?.toLowerCase() || "nse"}
                  companySymbol={index.name}
                  // defaultPeriod="1M"
                />
              </div>
            </section>
            <IndexPriceHistory points={oneMonthPrices} />

            {rows.length ? (
              <>
                {/* <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-2 mb-md-0 mb-3">
                  <div>
                    <h2 className="fs-4 fw-bold mb-1 text-body-emphasis">
                      List of {index.name} Stocks
                    </h2>
                    <p className="small text-secondary mb-0">
                      Constituents, weightage and live market performance.
                    </p>
                  </div>
                  <span className="small text-secondary">
                    Total: {meta.totalRecords} stocks
                  </span>
                </div> */}

                <ConstituentsTable
                  rows={finalRows}
                  currentPage={page}
                  totalPages={meta.totalPages}
                  totalRecords={meta.totalRecords}
                  slug={slug}
                  perPage={requestedPerPage}
                  indexName={index.name}
                />
              </>
            ) : null}
            <IndexFaqs faqs={faqs} />
          </div>

          {/* <div className="col-xl-3">
            <CommonSidebar ariaLabel="Index related links" />
          </div> */}
        </div>
      </BootstrapPageShell>
    </main>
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

function IndexPriceHistory({ points }) {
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
    <section className="mb-4">
      <div className="d-flex align-items-center justify-content-between py-3 border-bottom">
        <h2 className="h6 fw-bold mb-0 text-body-emphasis">
          1 Month Price History
        </h2>
        <small className="text-secondary">Daily close</small>
      </div>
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
    </section>
  );
}

async function resolveIndex(slug) {
  // const indices = await getExploreIndices();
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

function formatNumber(value, digits = 2) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value)
    : "—";
}

function formatSigned(value) {
  return Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${formatNumber(value)}`
    : "—";
}

function formatPercent(value) {
  return Number.isFinite(value) ? `${formatNumber(value)}%` : "—";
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

function formatShortDate(value) {
  const date = new Date(String(value).replace(" ", "T") + "+05:30");
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        timeZone: "Asia/Kolkata",
      }).format(date);
}
