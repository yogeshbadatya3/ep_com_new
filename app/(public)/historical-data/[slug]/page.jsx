import { cache, Suspense } from "react";
import { historicalRows } from "../../../../lib/page-data/historical-data.mjs";
import { notFound } from "next/navigation";

import {
  getCompanyBySlug,
  getHistoricalData,
  getPriceChartData,
  getHistoricalDataCompanyName,
} from "../../../../lib/services/stocks";

import DhanActions from "../../../../components/DhanActions";
import ExchangeQuote from "../ExchangeQuote";

import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import HistoricalDataTable from "./HistoricalDataTable";
import {
  WatchlistLayout,
  WatchlistPhoneButton,
  WatchlistPopupButton,
} from "../../../../components/watchlist-sidebar";
import { Breadcrumbs } from "../../../../components/breadcrumbs";

import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import StockSectionNav from "../../share-price/[slug]/stock-section-nav";
import { createRouteMetadata } from "../../../route-metadata";
import { getRobots } from "../../../../lib/seo-env.js";

// Bars the sticky watchlist sits below (same as the share-price page).
const WATCHLIST_OFFSET_SELECTORS = [".site-header", ".stock-section-nav-wrap"];
const BANNER_SLUGS = new Set(["tmcv", "reliance", "sbin", "suzlon", "wipro"]);

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Metadata and the page share a lookup only within this server render.
const getCompany = cache(getCompanyBySlug);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const routeMetadata = createRouteMetadata(`/historical-data/${slug}`);

  const company = await getCompany(slug);

  if (!company) notFound();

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

export default async function HistoricalDataPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;

  const company = await getCompany(slug);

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

  const prices = availableExchange
    ? getPriceChartData(coCode, { exchange: availableExchange })
    : Promise.resolve([]);

  return (
    <main className="historical-data-page">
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
              <a href="/sgxnifty" className="text-primary">
                <span
                  className="d-inline-block bg-primary rounded-circle me-1"
                  style={{ width: "1em", height: "1em", verticalAlign: "-.1em" }}
                  aria-hidden="true"
                />
                Check Gift Nifty (SGX Nifty) Live Price to predict the market.
                <i className="fa-solid fa-arrow-right text-primary ms-1" />
              </a>
            </div>

            {BANNER_SLUGS.has(slug) && (
              <div className="mt-3">
                <HomeAdBanner format="leaderboard" />
              </div>
            )}

            {/* Historical Data */}
            <div id="historical-data" className="mt-3">
              <HistoryHeader
                companyName={companyName}
                slug={slug}
                exchange={availableExchange}
                prices={prices}
              />
              <Suspense
                fallback={
                  <div role="status" className="mt-3 text-secondary" style={{ minHeight: "70vh" }}>
                    Loading historical prices…
                  </div>
                }
              >
                <HistoryRecords
                  prices={prices}
                  company={company}
                  slug={slug}
                  exchange={availableExchange}
                  query={query}
                />
              </Suspense>
            </div>
          </div>
        </WatchlistLayout>
      </BootstrapPageShell>
    </main>
  );
}

function DownloadLink({ href }) {
  return (
    <a
      href={href}
      download
      className={`btn btn-sm btn-outline-success ${href ? "" : "disabled"}`}
      aria-disabled={!href}
    >
      <i className="fa-solid fa-download me-2" aria-hidden="true" />
      Download Now
    </a>
  );
}

async function HistoryDownload({ prices, slug, exchange }) {
  const rows = await prices;
  const href = rows.length
    ? `/api/stocks/historical-data/${encodeURIComponent(slug)}?exchange=${exchange}`
    : undefined;
  return <DownloadLink href={href} />;
}

function HistoryHeader({ companyName, slug, exchange, prices }) {
  return (
    <div className="row g-3">
      <div className="col-12 col-xl-7">
        <h1 className="h4 fw-bold mb-0 text-body-emphasis">
          {companyName} Historical Data
        </h1>
      </div>

      <div className="col-12 col-xl-5">
        <div className="d-flex justify-content-md-end">
          <Suspense fallback={<DownloadLink />}>
            <HistoryDownload prices={prices} slug={slug} exchange={exchange} />
          </Suspense>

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
  );
}

async function HistoryRecords({ prices, company, slug, exchange, query }) {
  const priceChartData = await prices;
  const companyName = getHistoricalDataCompanyName(company);
  const requestedPerPage = [25, 50, 100].includes(Number(query?.perPage))
    ? Number(query?.perPage)
    : 25;

  const totalRecords = priceChartData.length;
  const totalPages = totalRecords
    ? Math.ceil(totalRecords / requestedPerPage)
    : 0;

  const requestedPage = Math.max(Number.parseInt(query?.page, 10) || 1, 1);
  const currentPage = totalPages ? Math.min(requestedPage, totalPages) : 1;

  const pageStart = (currentPage - 1) * requestedPerPage;
  const pageTableData = historicalRows(priceChartData, pageStart, requestedPerPage);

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
        description: `Historical ${exchange?.toUpperCase() || "stock"} market data for ${companyName}, including price, open, high, low and volume.`,
        url: companyUrl,
        inLanguage: "en-IN",
        isPartOf: {
          "@type": "WebPage",
          "@id": `${companyUrl}#webpage`,
        },
        creator: {
          "@type": "Organization",
          name: "EquityPandit Media",
          url: siteUrl,
        },
        publisher: {
          "@type": "Organization",
          name: "EquityPandit Media",
          url: siteUrl,
        },
        temporalCoverage:
          totalRecords > 0
            ? `${priceChartData[totalRecords - 1]?.upd_Date || ""}/${priceChartData[0]?.upd_Date || ""}`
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
      numberOfItems: totalRecords,
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      itemListElement: pageTableData.map((row, position) => ({
        "@type": "ListItem",
        position: pageStart + position + 1,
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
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
      {BANNER_SLUGS.has(slug) && totalRecords > 0 && (
        <div className="mt-4">
          <HomeAdBanner format="billboard" />
        </div>
      )}
    </>
  );
}
