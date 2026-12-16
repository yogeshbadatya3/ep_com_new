import { notFound } from "next/navigation";

import {
  getCompanyBySlug,
  getHistoricalData,
  getPriceChartData,
  getHistoricalDataCompanyName,
} from "../../../../lib/services/stocks";

import StockPerformanceChart from "../../../../components/StockPerformanceChart";

import DhanActions from "../../../../components/DhanActions";
import ExchangeQuote from "../ExchangeQuote";

import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import HistoricalDataTable from "./HistoricalDataTable";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import {
  WatchlistLayout,
  WatchlistPhoneButton,
  WatchlistPopupButton,
} from "../../../../components/watchlist-sidebar";
import { Breadcrumbs } from "../../../../components/breadcrumbs";

import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import { getSeoKeywords } from "../../../../lib/seo-keywords";
import StockSectionNav from "../../share-price/[slug]/stock-section-nav";
import { getRobots } from "../../../../lib/seo-env.js";
import { createRouteMetadata } from "../../../route-metadata";

// Bars the sticky watchlist sits below (same as the share-price page).
const WATCHLIST_OFFSET_SELECTORS = [".site-header", ".stock-section-nav-wrap"];

export const dynamic = "force-dynamic";
export const revalidate = 0;

/* ==========================================================================
   Historical Table Columns
   ========================================================================== */
const historicalTableColumns = [
  {
    key: "date",
    title: "Date",
  },
  {
    key: "price",
    title: "CMP",
  },
  {
    key: "changePercent",
    title: "Change(%)",
  },
  {
    key: "open",
    title: "Open",
  },
  {
    key: "high",
    title: "High",
  },
  {
    key: "low",
    title: "Low",
  },
  {
    key: "volume",
    title: "Volume",
  },
];

/* ==========================================================================
   Metadata
   ========================================================================== */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const routeMetadata = createRouteMetadata(`/historical-data/${slug}`);

  const company = await getCompanyBySlug(slug);

  if (!company) {
    return {
      ...routeMetadata,
      title: "Historical Data Not Found",
      description:
        "The requested historical stock data page could not be found.",
      keywords: getSeoKeywords(["historical data not found"]),
      robots: getRobots(),
    };
  }

  const companyName = getHistoricalDataCompanyName(company);
  // Same <title> and description as the live
  // www.equitypandit.com/historical-data/ pages, which drop "Ltd" from the
  // company name
  const seoName = String(companyName || "")
    .replace(/\s+(ltd\.?|limited)$/i, "")
    .trim();
  const symbol = String(company.Symbol || "").trim() || seoName;
  // Titles written by hand on the live site (its SBI title says
  // "SSBINBIN" by mistake; SBIN is meant)
  const liveTitles = {
    sbin: "SBI Share Price, State Bank of India Historical Data, SBIN share price history, Live NSE/BSE, Stock Price Today, and Target, Latest News and Analysis",
    indigo:
      "Indigo Airlines Share Value, INDIGO Historical Data, INDIGO share price history, Live NSE/BSE, Stock Price Today, and Target, Latest News and Analysis",
  };
  const title =
    liveTitles[String(slug).toLowerCase()] ??
    `${seoName} Share Price, Historical Data, ${symbol} share price history, Live NSE/BSE, Stock Price Today, and Target, Latest News and Analysis`;
  const description = `${seoName} Historical Data, Stock Analysis, Buy/Sell Signal, Targets, Charts, Latest News, Technical Analysis, Fundamental Analysis, Live NSE/BSE Updates, Financial data and Ratios.`;

  return {
    ...routeMetadata,
    // The live title has no brand, so skip the layout template
    title: { absolute: title },
    description,
    keywords: [
      `${companyName} historical data`,
      `${companyName} share price history`,
      `${companyName} NSE data`,
      `${companyName} BSE data`,
    ],
    robots: getRobots(),
    alternates: {
      ...routeMetadata.alternates,
      canonical: `/historical-data/${slug}`,
    },
    openGraph: {
      ...routeMetadata.openGraph,
      title,
      description,
      url: `${siteUrl}/historical-data/${slug}`,
      siteName: "EquityPandit",
      type: "website",
    },
    twitter: {
      ...routeMetadata.twitter,
      card: "summary_large_image",
      title,
      description,
    },
  };
}

function hasUsableExchangeData(data) {
  if (!data) {
    return false;
  }

  const price = data.Price ?? data.price;

  return price !== null && price !== undefined && price !== "";
}

function getAvailableExchange(historicalData) {
  if (hasUsableExchangeData(historicalData?.nse)) {
    return "nse";
  }

  if (hasUsableExchangeData(historicalData?.bse)) {
    return "bse";
  }

  return null;
}

/**
 * Get the best available symbol/code.
 */
function getCompanySymbol(company, historicalData) {
  /*
   * NSE symbol.
   */
  const nseSymbol = historicalData?.nse?.symbol?.trim();

  if (nseSymbol) {
    return nseSymbol;
  }

  /*
   * BSE symbol.
   */
  const bseSymbol = historicalData?.bse?.symbol?.trim();

  if (bseSymbol) {
    return bseSymbol;
  }

  /*
   * CompanyMaster / CompanySearch symbol.
   */
  const companySymbol = company?.Symbol?.trim();

  if (companySymbol) {
    return companySymbol;
  }

  /*
   * BSE code fallback.
   */
  const bseCode = historicalData?.bse?.Sc_code || company?.Sc_Code;

  if (bseCode) {
    return String(bseCode);
  }

  return "—";
}

function calculateChange(price, previousClose) {
  const currentPrice = Number(price);
  const previousClosingPrice = Number(previousClose);

  if (
    !Number.isFinite(currentPrice) ||
    !Number.isFinite(previousClosingPrice) ||
    previousClosingPrice === 0
  ) {
    return null;
  }

  return ((currentPrice - previousClosingPrice) / previousClosingPrice) * 100;
}

/* ==========================================================================
   Main Page
   ========================================================================== */
export default async function HistoricalDataPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;

  const company = await getCompanyBySlug(slug);

  if (!company) {
    notFound();
  }

  const coCode = Number(
    company?.Co_Code ?? company?.co_code ?? company?.coCode,
  );

  if (!Number.isFinite(coCode)) {
    notFound();
  }

  /* ------------------------------------------------------------------------
     Company Information
     ------------------------------------------------------------------------ */
  const companyName = getHistoricalDataCompanyName(company);
  const dhanIsin =
    company?.ISIN ?? company?.Isin ?? company?.isin ?? company?.ISIN_Code ?? "";
  const breadcrumbs = getBreadcrumbs(`/historical-data/${slug}`);

  /* ------------------------------------------------------------------------
     Current NSE + BSE Data
     ------------------------------------------------------------------------ */
  const historicalData = await getHistoricalData(coCode);
  const availableExchange = getAvailableExchange(historicalData);
  const companySymbol = getCompanySymbol(company, historicalData);

  /* ------------------------------------------------------------------------
     Historical Price Data
     ------------------------------------------------------------------------ */
  const priceChartData = availableExchange
    ? await getPriceChartData(coCode, {
        exchange: availableExchange,
      })
    : [];

  /* ------------------------------------------------------------------------
     Historical Table Data
     ------------------------------------------------------------------------ */
  const tableData = Array.isArray(priceChartData)
    ? priceChartData.map((item, index) => {
        const previousItem = priceChartData[index + 1];
        const changePercent = calculateChange(item.price, previousItem?.price);

        return {
          id: `${item.upd_Date}-${index}`,
          date: item.upd_Date,
          price: item.price,
          open: item.Open,
          high: item.High,
          low: item.Low,
          volume: item.volume,
          changePercent,
        };
      })
    : [];

  const requestedPerPage = [25, 50, 100].includes(Number(query?.perPage))
    ? Number(query?.perPage)
    : 25;

  const totalRecords = tableData.length;
  const totalPages = totalRecords
    ? Math.ceil(totalRecords / requestedPerPage)
    : 0;

  const requestedPage = Math.max(Number.parseInt(query?.page, 10) || 1, 1);
  const currentPage = totalPages ? Math.min(requestedPage, totalPages) : 1;

  const pageStart = (currentPage - 1) * requestedPerPage;
  const pageTableData = tableData.slice(
    pageStart,
    pageStart + requestedPerPage,
  );

  /* ------------------------------------------------------------------------
     CSV
     ------------------------------------------------------------------------ */
  const csvHeaders = historicalTableColumns
    .map((column) => {
      const value = String(column.title ?? "");

      return `"${value.replace(/"/g, '""')}"`;
    })
    .join(",");

  const csvRows = tableData.map((row) =>
    historicalTableColumns
      .map((column) => {
        const value = String(row[column.key] ?? "")
          .replace(/"/g, '""')
          .replace(/\r?\n|\r/g, " ");

        return `"${value}"`;
      })
      .join(","),
  );

  const csvContent = [csvHeaders, ...csvRows].join("\r\n");

  const csvHref = `data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(
    csvContent,
  )}`;

  const csvFileName = `${String(companyName || "historical-data")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")}-historical-data.csv`;

  /* ------------------------------------------------------------------------
     Structured Data
     ------------------------------------------------------------------------ */
  const companyUrl = `${siteUrl}/historical-data/${slug}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${companyUrl}#webpage`,
    url: companyUrl,
    name: `${companyName} Historical Data, Share Price & Market Data`,
    description: `View ${companyName} NSE and BSE market data including share price, open, high, low, volume, 52 week high and 52 week low.`,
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
          name: "Historical Data",
          item: `${siteUrl}/historical-data`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: companyName,
          item: companyUrl,
        },
      ],
    },
    mainEntity: {
      "@type": "Corporation",
      name: companyName,
      ...(company.Symbol
        ? {
            tickerSymbol: company.Symbol.trim(),
          }
        : {}),
      ...(company.ISIN || company.Isin || company.isin || company.ISIN_Code
        ? {
            isin:
              company.ISIN ?? company.Isin ?? company.isin ?? company.ISIN_Code,
          }
        : {}),
      ...(company.sect_name
        ? {
            industry: company.sect_name,
          }
        : {}),
      subjectOf: {
        "@type": "Dataset",
        "@id": `${companyUrl}#dataset`,
        name: `${companyName} Historical Market Data`,
        description: `Historical NSE market data for ${companyName}, including price, open, high, low and volume.`,
        url: companyUrl,
        inLanguage: "en-IN",
        isPartOf: {
          "@type": "WebPage",
          "@id": `${companyUrl}#webpage`,
        },
        creator: {
          "@type": "Organization",
          name: "EquityPandit",
          url: siteUrl,
        },
        publisher: {
          "@type": "Organization",
          name: "EquityPandit",
          url: siteUrl,
        },
        temporalCoverage:
          tableData.length > 0
            ? `${tableData[tableData.length - 1]?.date || ""}/${tableData[0]?.date || ""}`
            : undefined,
        variableMeasured: [
          "Closing Price",
          "Change Percentage",
          "Open Price",
          "High Price",
          "Low Price",
          "Trading Volume",
        ],
      },
    },
    hasPart: {
      "@type": "ItemList",
      "@id": `${companyUrl}#historical-records`,
      name: `${companyName} Historical Price Records`,
      description: `Historical daily price records for ${companyName}.`,
      numberOfItems: tableData.length,
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      itemListElement: tableData.map((row, position) => ({
        "@type": "ListItem",
        position: position + 1,
        name: `${companyName} historical price on ${row.date}`,
      })),
    },
    about: {
      "@type": "Corporation",
      name: companyName,
      ...(company.Symbol
        ? {
            tickerSymbol: company.Symbol.trim(),
          }
        : {}),
    },
  };

  /* ==========================================================================
     ONE RETURN
     ========================================================================== */
  return (
    <main className="historical-data-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <StockSectionNav
        symbol={company.Symbol}
        slug={slug}
        initialSection="#historical-data"
        currentPage="historical-data"
      />
      <BootstrapPageShell>
        <WatchlistLayout
          activeCoCode={String(coCode)}
          offsetSelectors={WATCHLIST_OFFSET_SELECTORS}
        >
          <div className="seo-layout">
            <div className="d-flex flex-column flex-md-row justify-content-between gap-2">
              <div className="d-flex align-items-start justify-content-between gap-2 min-w-0">
                <div className="min-w-0">
                  <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
                {/* Phones: watchlist button in the breadcrumb row */}
                <WatchlistPhoneButton />
              </div>

              <div className="flex-shrink-0">
                <DhanActions isin={dhanIsin} variant="historical" />
              </div>
            </div>

            {/* Tablet and up: watchlist tab on the left edge */}
            <div className="d-flex">
              <WatchlistPopupButton />
            </div>

            {/* Company Header */}
            <div className="d-flex flex-column flex-xl-row gap-2 align-items-stretch">
              <div className="order-1 order-xl-2 flex-shrink-0 mb-1 mb-md-0 d-none">
                <DhanActions isin={dhanIsin} variant="historical" />
              </div>

              <div className="order-2 order-xl-1 flex-grow-1 d-none">
                <h1 className="fs-3 fw-bold lh-sm mb-1 text-body-emphasis">
                  {companyName}
                </h1>

                <div className="d-flex flex-wrap gap-3 small lh-sm text-secondary">
                  {hasUsableExchangeData(historicalData?.nse) && (
                    <div className="text-nowrap">
                      <strong>NSE</strong>
                      {" : "}
                      {historicalData.nse.symbol?.trim() ||
                        company.Symbol?.trim() ||
                        "—"}
                    </div>
                  )}

                  {hasUsableExchangeData(historicalData?.bse) && (
                    <div className="text-nowrap">
                      <strong>BSE</strong>
                      {" : "}
                      {historicalData.bse.Sc_code || company.Sc_Code || "—"}
                    </div>
                  )}

                  {company.sect_name && (
                    <div className="text-nowrap">
                      <strong>Sector</strong>
                      {" : "}
                      {company.sect_name}
                    </div>
                  )}
                </div>
              </div>

              <div className="order-3 d-none flex-shrink-0">
                <form
                  method="POST"
                  action="/ask-the-analyst"
                  className="d-inline"
                >
                  <input
                    type="hidden"
                    name="companySymbol"
                    value={company.Symbol?.trim() || ""}
                  />

                  <button
                    type="submit"
                    className="border-0 bg-transparent p-0 m-0 text-decoration-none"
                  >
                    <span className="d-inline-block p-2 rounded-3 bg-primary bg-opacity-10 text-primary text-nowrap">
                      <small className="text-primary">
                        Buy, Sell or Hold{" "}
                        {company.Symbol?.trim() || companyName} ?{" "}
                        <b className="text-primary-emphasis">Ask The Analyst</b>
                        <i className="ms-2 fa fa-arrow-right" />
                      </small>
                    </span>
                  </button>
                </form>
              </div>
            </div>

            {/* Mobile Links */}
            <div className="d-none gap-3 mt-3 overflow-auto">
              <a
                href="/fii-dii-data"
                className="flex-fill text-decoration-none p-2 rounded-3 bg-primary bg-opacity-10 text-primary"
              >
                <small className="text-primary-emphasis d-flex justify-content-between align-items-center">
                  <span>Check FII DII Activity</span>
                  <i className="ms-2 fa fa-arrow-right" />
                </small>
              </a>

              <a
                href="/prediction"
                className="flex-fill text-decoration-none p-2 rounded-3 bg-primary bg-opacity-10 text-primary"
              >
                <small className="text-primary-emphasis d-flex justify-content-between align-items-center">
                  <span>Market Prediction</span>
                  <i className="ms-2 fa fa-arrow-right" />
                </small>
              </a>

              <a
                href="/weekly-outlook"
                className="flex-fill text-decoration-none p-2 rounded-3 bg-primary bg-opacity-10 text-primary"
              >
                <small className="text-primary-emphasis d-flex justify-content-between align-items-center">
                  <span>Weekly Outlook</span>
                  <i className="ms-2 fa fa-arrow-right" />
                </small>
              </a>
            </div>

            {/* NSE + BSE */}
            <div className="mt-3">
              <ExchangeQuote
                companyName={companyName}
                symbol={companySymbol}
                sector={company?.sect_name}
                bseCode={historicalData?.bse?.Sc_code || company?.Sc_Code || ""}
                slug={slug}
                availableExchange={availableExchange}
                nse={historicalData?.nse}
                bse={historicalData?.bse}
              />
            </div>

            {/* Gift Nifty */}
            <div className="mt-3 small">
              <a
                href="/sgxnifty"
                className="text-primary"
                aria-disabled={!tableData?.length}
              >
                <i className="fa-solid fa-circle text-primary me-1" />
                Check Gift Nifty (SGX Nifty) Live Price to predict the market.
                <i className="fa-solid fa-arrow-right text-primary ms-1" />
              </a>
            </div>

            {/* Historical Data */}
            <div id="historical-data" className="mt-3">
              <div className="row g-3">
                <div className="col-12 col-xl-7">
                  <h2 className="h4 fw-bold mb-0 text-body-emphasis">
                    {companyName} Historical Data
                  </h2>
                </div>

                <div className="col-12 col-xl-5">
                  <div className="d-flex justify-content-md-end">
                    <a
                      href={tableData?.length ? csvHref : undefined}
                      download={csvFileName}
                      className={`btn btn-sm btn-outline-success ${
                        !tableData?.length ? "disabled" : ""
                      }`}
                      aria-disabled={!tableData?.length}
                    >
                      <i
                        className="fa-solid fa-download me-2"
                        aria-hidden="true"
                      />
                      Download Now
                    </a>

                    <a
                      href={`/share-price/${slug}#chart`}
                      className="btn btn-sm btn-outline-primary ms-2"
                    >
                      <i
                        className="fa-solid fa-chart-simple me-2"
                        aria-hidden="true"
                      />
                      View Chart
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <HistoricalDataTable
                  rows={pageTableData}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalRecords={totalRecords}
                  perPage={requestedPerPage}
                  slug={slug}
                />
              </div>

              <div className="mt-3 d-none">
                <div className="border rounded-3 p-2">
                  {/* <StockPerformanceChart
                    coCode={coCode}
                    exchange={availableExchange || "nse"}
                    companySymbol={company.Symbol?.trim() || companyName}
                  /> */}
                </div>
              </div>
            </div>
          </div>

          {/* Right sidebar removed so the watchlist fits, same as share-price.
          <div className="col-12 col-xl-3">
            <CommonSidebar ariaLabel={`${companyName} related market links`} />
          </div> */}
        </WatchlistLayout>
      </BootstrapPageShell>
    </main>
  );
}
