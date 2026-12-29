import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StockExchangeProvider, SharePriceChart } from "./stock-exchange-context";
import { hasUsableQuote } from "../../../../lib/stock-exchange";
import DhanActions from "../../../../components/DhanActions";
import StockReturnCalculator from "./stock-return-calculator";
import StockAnalysisClient from "./stock-analysis-client";
import { asDisplayText } from "./technical-summary";
import HistoricalDataViewToggle from "./historical-data-view-toggle";
import RatingBreakdownTabs from "./rating-breakdown-tabs";
import StockSectionNav from "./stock-section-nav";
import SharePriceFaq from "./share-price-faq";
import DeferredSectionsClient from "./deferred-sections-client";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import {
  WatchlistLayout,
  WatchlistPhoneButton,
  WatchlistPopupButton,
} from "../../../../components/watchlist-sidebar";
import { CommonTable } from "../../../../components/CommonTable";

import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import { createRouteMetadata } from "../../../route-metadata";
import { getSeoKeywords } from "../../../../lib/seo-keywords";
import {
  getCompanyBySlug,
  getHistoricalDataCompanyName,
  getKeyFinancialRatios,
  getMarketScanSectors,
  getMarketStocks,
  getPriceChartData,
  getStockQuote,
  getStockRatings,
} from "../../../../lib/services/stocks";
import { getRobots } from "../../../../lib/seo-env";
import { ProtectedRatingTiles, RatingHero } from "./RatingCard";
import { ServerLoginRequiredSection } from "../../../../components/auth/ServerLoginRequiredSection";
import { LockedValue } from "../../../../components/auth/LoginRequiredSection";

export const revalidate = 0;

// The watchlist occupies its own column beside the stock section nav, so it
// only needs to stick below the site header.
const WATCHLIST_OFFSET_SELECTORS = [".site-header"];
const MAX_SECTOR_STOCKS = 10;

// Per-request dedupe only (not a data cache): generateMetadata and the page
// both need the company, so the CompanySearch call runs once per request.
const getCompany = cache((slug) => getCompanyBySlug(slug));

async function getStockCoreData(coCode) {
  const quotesPromise = settle(getStockQuote(coCode, "nse"), null).then(
    async (quote) => ({
      quote,
      // Leave BSE unloaded until requested, unless NSE has no usable data.
      bseQuote: hasUsableQuote(quote)
        ? undefined
        : await settle(getStockQuote(coCode, "bse"), null),
    }),
  );
  // Start five-year history once the exchange is known. Only the historical
  // section needs it, so let the quote and the interactive chart render first.
  const historyPromise = quotesPromise.then(({ quote, bseQuote }) =>
    settle(
      getPriceChartData(coCode, {
        exchange: getPrimaryExchange(quote, bseQuote),
      }),
      [],
    ),
  );
  // Technical scan and market prediction are the slowest calls; their
  // sections fetch them in the browser so they do not delay this HTML.
  const ratiosPromise = settle(getKeyFinancialRatios(coCode, "S"), []).then(buildRatioRows);
  const [{ quote, bseQuote }, ratings] = await Promise.all([
    quotesPromise,
    settle(getStockRatings(coCode), []),
  ]);

  return {
    quote,
    bseQuote,
    ratings,
    historyPromise,
    ratiosPromise,
  };
}

async function settle(promise, fallback) {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

// Keep company names readable and consistent across metadata and structured
// data, including company names that need a short title label.
function getSeoCompanyName(companyName) {
  return String(companyName || "")
    .replace(/\s+(ltd\.?|limited)$/i, "")
    .trim();
}

// Route-specific copy for companies whose brand or ticker needs explanation.
const stockSeoOverrides = {
  lt: {
    title: "L&T Share Price Today | Larsen & Toubro Stock Price",
    description:
      "View L&T share price live on NSE and BSE, with price charts, historical data, financials, technical analysis, and company news.",
  },
  sbin: {
    title: "SBI Share Price Today | State Bank of India NSE/BSE",
    description:
      "Track SBI share price today with live NSE/BSE data, charts, historical prices, financials, technical analysis, and company news.",
  },
  tmpv: {
    title: "Tata Motors PV Share Price Today | Live Stock Price",
    description:
      "Track Tata Motors Passenger Vehicles share price with live NSE/BSE data, charts, historical prices, financials, and company updates.",
  },
  idea: {
    title: "Vodafone Idea Share Price Today | Live Stock Price",
    description:
      "Track Vodafone Idea share price with live NSE/BSE updates, charts, historical data, financials, technical analysis, and company news.",
  },
};

function getSeoTitle(slug, companyName, symbol) {
  const custom = stockSeoOverrides[String(slug).toLowerCase()];
  if (custom) return custom.title;
  const name = getSeoCompanyName(companyName);
  // The quote API pads some symbols with spaces
  const code = String(symbol || "").trim() || name;
  const prefix = `${code} Share Price Today | `;
  const suffix = " Live NSE/BSE";
  const titleName = shortenForSeo(name, 60 - prefix.length - suffix.length);
  return `${prefix}${titleName}${suffix}`;
}

function getSeoDescription(slug, companyName, symbol) {
  const custom = stockSeoOverrides[String(slug).toLowerCase()];
  if (custom) return custom.description;
  const name = getSeoCompanyName(companyName);
  const code = String(symbol || "").trim() || name;
  const copy = `Track ${name} (${code}) share price today with live NSE/BSE data, charts, historical prices, financials and company news.`;
  return shortenForSeo(copy, 135);
}

function shortenForSeo(value, maxLength) {
  const text = String(value || "").trim();
  if (text.length <= maxLength) return text;
  if (maxLength <= 1) return text.slice(0, maxLength);

  const clipped = text.slice(0, maxLength - 1);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${(lastSpace > maxLength / 2 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const company = await getCompany(slug);
  const routeMetadata = createRouteMetadata(`/share-price/${slug}`);

  if (!company) {
    return {
      ...routeMetadata,
      title: "Share Price Not Found",
      description: "The requested share price page could not be found.",
      keywords: getSeoKeywords(["share price not found"]),
      // The page still answers 200, so keep this "not found" page out of
      // search
      robots: getRobots({ noIndex: true }),
    };
  }
  const companyName = getHistoricalDataCompanyName(company);
  const symbol = getValue(company, ["Symbol", "symbol"]);
  const title = getSeoTitle(slug, companyName, symbol);
  const description = getSeoDescription(slug, companyName, symbol);

  return {
    ...routeMetadata,
    // The live title has no brand, so skip the layout template
    title: { absolute: title },
    description,
    keywords: [
      `${companyName} share price`,
      `${symbol || companyName} stock price`,
      `${companyName} share price today`,
      `${companyName} NSE BSE price`,
    ],
    robots: getRobots(),
    alternates: {
      ...routeMetadata.alternates,
      canonical: `/share-price/${slug}`,
    },
    openGraph: {
      ...routeMetadata.openGraph,
      title,
      description,
      url: `${siteUrl}/share-price/${slug}`,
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

export default async function SharePriceDetailPage({ params }) {
  const { slug } = await params;
  const company = await getCompany(slug);

  if (!company) {
    notFound();
  }

  const coCode = Number(getValue(company, ["Co_Code", "co_code", "coCode"]));

  if (!Number.isFinite(coCode)) {
    notFound();
  }

  const coreData = await getStockCoreData(coCode);
  const primaryExchange = getPrimaryExchange(coreData.quote, coreData.bseQuote);
  const quote = hasUsableQuote(coreData.quote)
    ? coreData.quote
    : hasUsableQuote(coreData.bseQuote)
      ? coreData.bseQuote
      : coreData.quote || coreData.bseQuote;
  const companyName =
    asDisplayText(getHistoricalDataCompanyName(company)) ||
    asDisplayText(getQuoteCompanyName(quote));
  const symbol =
    asDisplayText(getValue(quote, ["symbol", "Symbol"])) ||
    asDisplayText(getValue(company, ["Symbol", "symbol"]));
  const bseCode =
    asDisplayText(
      getValue(coreData.bseQuote, ["Sc_code", "SC_CODE", "sc_code"]),
    ) || asDisplayText(getValue(company, [
      "BSECode", "bseCode", "Sc_Code", "sc_code", "SC_CODE",
    ]));
  const sector =
    asDisplayText(getValue(quote, ["sect_name", "Sector", "sector"])) ||
    asDisplayText(getValue(company, ["sect_name", "Sector", "sector"]));
  const relatedStocksData = await getRelatedStocks({
    sector,
    coCode,
    symbol,
    companyName,
    ratings: coreData.ratings,
    price: getNumber(quote, ["Price", "price"]),
  });
  const isin = asDisplayText(
    getValue(company, ["ISIN", "Isin", "isin", "ISIN_Code"]),
  );
  const price = getNumber(quote, ["Price", "price"]);
  const priceDiff = getNumber(quote, ["PriceDiff", "Pricediff", "priceDiff"]);
  const changePercent = getNumber(quote, ["change", "Change"]);
  const isPositive = (priceDiff ?? changePercent ?? 0) >= 0;
  const lastUpdated = getValue(quote, ["Upd_Time", "upd_Time", "date"]);
  const faqPromise = coreData.ratiosPromise.then((ratios) =>
    buildFaq({ companyName, price, ratios, quote, lastUpdated }),
  );
  const breadcrumbs = buildSharePriceBreadcrumbs(slug, symbol);
  const companyUrl = `${siteUrl}/share-price/${slug}`;
  const ratings = normalizeRatings(coreData.ratings);
  const showBanners = slug === "adaniports";
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${companyUrl}#webpage`,
      url: companyUrl,
      name: getSeoTitle(slug, companyName, symbol),
      description: getSeoDescription(slug, companyName, symbol),
      inLanguage: "en-IN",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "EquityPandit",
        url: siteUrl,
      },
      breadcrumb: {
        "@id": `${companyUrl}#breadcrumb`,
      },
      mainEntity: {
        "@type": "Corporation",
        name: companyName,
        ...(symbol ? { tickerSymbol: symbol } : {}),
        ...(isin ? { isin } : {}),
        ...(sector ? { industry: sector } : {}),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${companyUrl}#breadcrumb`,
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
          name: "Share Price",
          item: `${siteUrl}/share-price`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: companyName,
          item: companyUrl,
        },
      ],
    },
  ];

  return (
    <main id="main-content" className="share-price-detail-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <BootstrapPageShell>
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 gap-md-3 mb-3">
          <div className="overflow-hidden ps-2" style={{ minWidth: 0 }}>
            <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />
          </div>
          {isin ? (
            <div className="d-flex justify-content-start justify-content-md-end flex-shrink-0 col-12 col-md-auto" style={{ minHeight: 41 }}>
              <Suspense fallback={null}>
                <DhanActions isin={isin} />
              </Suspense>
            </div>
          ) : null}
        </div>

        <WatchlistLayout
          activeCoCode={String(coCode)}
          offsetSelectors={WATCHLIST_OFFSET_SELECTORS}
        >
          <div className="d-flex justify-content-end d-md-none mb-2">
            <WatchlistPhoneButton />
          </div>

          {/* Tablet and up: tab on the left edge of the screen, just above
              the stock card */}
          <div className="d-flex">
            <WatchlistPopupButton />
          </div>

          {/* Page H1 for search engines and screen readers; not shown on
              screen, where RatingHero shows the company name */}
          <h1 className="visually-hidden">
            {`${ratings.companyName || companyName} Share Price`}
          </h1>

          <StockExchangeProvider
            key={coCode}
            coCode={coCode}
            initialExchange={primaryExchange}
            nse={coreData.quote}
            bse={coreData.bseQuote}
          >
            <RatingHero
              availableExchange={primaryExchange}
              overallRating={ratings.finalRating}
              protectedRatingSection={
                // <ServerLoginRequiredSection
                //   label="Sign in to view Fundamental and technical ratings"
                //   preview={<ProtectedRatingTiles locked />}
                // >
                  <ProtectedRatingTiles
                    fundamental={ratings.fundamentalRating}
                    technical={ratings.technicalRating}
                  />
                // </ServerLoginRequiredSection>
              }
              bseCode={bseCode}
              changePercent={changePercent}
              coCode={coCode}
              companyName={ratings.companyName || companyName}
              dayHigh={getNumber(quote, ["High_Price", "HIGH_PRICE", "high"])}
              dayLow={getNumber(quote, ["Low_Price", "LOW_PRICE", "low"])}
              lastUpdated={lastUpdated}
              open={getNumber(quote, ["open_Price", "Open_Price"])}
              previousClose={getNumber(quote, ["Oldprice", "OldPrice"])}
              price={price}
              priceDiff={priceDiff}
              sector={ratings.sectorName || sector}
              sectorRank={relatedStocksData.sectorRank}
              slug={slug}
              symbol={ratings.symbol || symbol}
              volume={getNumber(quote, ["Volume", "volume"])}
              weekHigh={getNumber(quote, ["HI_52_WK"])}
              weekLow={getNumber(quote, ["LO_52_WK"])}
            />

            <StockSectionNav symbol={symbol} />

            <section id="chart" className="mt-3 mt-lg-4">
              <div className="row gy-3 gx-3">
                <div className="col-lg-4 d-flex">
                  <Suspense fallback={<KeyRatiosCard ratios={buildRatioRows([])} loading />}>
                    <StockRatios ratiosPromise={coreData.ratiosPromise} />
                  </Suspense>
                </div>
                <div className="col-lg-8 d-flex">
                  <div className="border rounded-3 bg-body p-2 p-md-3 h-100 w-100">
                    <SharePriceChart companySymbol={symbol || companyName} />
                    <div className="text-end mt-2">
                      <Link
                        href={`/technical-chart/${encodeURIComponent((symbol || slug).trim().toUpperCase())}`}
                        prefetch={false}
                        className="small fw-semibold link-primary"
                      >
                        Open technical chart <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </StockExchangeProvider>
          {showBanners && <SharePriceBanner format="leaderboard" />}
          <RatingBreakdownSection ratings={coreData.ratings} />

          <StockAnalysisSection
            coCode={coCode}
            companyName={companyName}
            lastUpdated={lastUpdated}
            quote={quote}
            symbol={symbol}
          />
          <section id="historical-data" className="mt-3 mt-lg-4">
            <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
              {symbol || companyName} Historical Data
            </h2>
            <Suspense fallback={<HistoryPlaceholder />}>
              <PriceHistorySection
                historyPromise={coreData.historyPromise}
                slug={slug}
                symbol={symbol}
              />
            </Suspense>
          </section>
          {showBanners && <SharePriceBanner format="billboard" />}
          <DeferredSectionsClient
            key={`deferred-sections-${coCode}`}
            beforeCorporateActions={showBanners && <SharePriceBanner format="leaderboard" />}
            coCode={coCode}
            company={company}
            companyName={companyName}
            isin={isin}
            symbol={symbol}
          />

          <RelatedStocksSection stocks={relatedStocksData.stocks} sector={sector} />

          <Suspense fallback={<div id="faqs" aria-busy="true" />}>
            <StockFaq faqPromise={faqPromise} />
          </Suspense>

          {/* <aside className="col-xl-3">
            <CommonSidebar ariaLabel={`${companyName} related market links`} />
          </aside> */}
        </WatchlistLayout>
      </BootstrapPageShell>
    </main>
  );
}

function SharePriceBanner({ format }) {
  return (
    <div className="mt-3 mt-lg-4">
      <HomeAdBanner format={format} />
    </div>
  );
}

async function StockFaq({ faqPromise }) {
  const faq = await faqPromise;
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <SharePriceFaq id="faqs" faqs={faq} />
    </>
  );
}

async function getRelatedStocks({ sector, coCode, symbol, companyName, ratings: currentRatingsPayload, price }) {
  if (!sector) return { stocks: [], sectorRank: null };
  const sectors = await settle(
    getMarketScanSectors({ perPage: 1000, currentPage: 1 }),
    [],
  );
  const normalize = (value) => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const matchingSector = sectors.find((item) =>
    normalize(item?.sectorName ?? item?.SectorName ?? item?.name ?? item?.Name) === normalize(sector),
  );
  const sectorCode = matchingSector?.sectorCode ?? matchingSector?.SectorCode ?? matchingSector?.code ?? matchingSector?.Code ?? matchingSector?.id;
  if (sectorCode == null || sectorCode === "") {
    return { stocks: [], sectorRank: null };
  }

  const { data: peers } = await settle(
    getMarketStocks({ sectorCode, perPage: 1000, currentPage: 1 }),
    { data: [], meta: {} },
  );
  const currentCode = String(coCode);
  const currentSymbol = String(symbol || "").trim().toLowerCase();
  const visiblePeers = (peers || []).slice(0, MAX_SECTOR_STOCKS);
  const candidates = visiblePeers
    .filter((item) => String(item?.coCode ?? item?.Co_Code ?? item?.co_code ?? "") !== currentCode)
    .filter((item) => String(item?.symbol ?? item?.Symbol ?? "").trim().toLowerCase() !== currentSymbol)
    .filter((item) => item?.symbol ?? item?.Symbol)
    .slice(0, MAX_SECTOR_STOCKS - 1);

  const stocks = await Promise.all(candidates.map(async (item) => {
    const peerCode = item?.coCode ?? item?.Co_Code ?? item?.co_code;
    const payload = peerCode ? await settle(getStockRatings(peerCode), null) : null;
    const rating = getRatingsSource(payload);
    const stockSymbol = asDisplayText(getValue(item, ["symbol", "Symbol"]));
    const name = asDisplayText(getValue(item, ["coName", "companyName", "name", "CompanyName"])) || stockSymbol;
    return {
      symbol: stockSymbol,
      name,
      href: `/share-price/${stockSymbol.toLowerCase()}`,
      technicalRating: getNumber(rating?.technical, ["rating", "rawRating"])
        ?? getNumber(rating, ["technicalRating", "TechnicalRating", "technical_rating"]),
      fundamentalRating: getNumber(rating?.fundamental, ["rating", "rawRating"])
        ?? getNumber(rating, ["fundamentalRating", "FundamentalRating", "fundamental_rating"]),
      finalRating: getNumber(rating?.final, ["rating", "rawRating"])
        ?? getNumber(rating, ["finalRating", "FinalRating", "final_rating"]),
      marketCap: getValue(item, ["mCap", "mcap", "marketCap", "MarketCap", "market_cap"]),
      marketCapType: getValue(item, ["mCapType", "mcapType", "marketCapType", "MarketCapType", "market_cap_type"]),
      price: getNumber(item, ["price", "Price", "currentPrice", "current_price", "ltp", "LTP", "close"]),
    };
  }));

  const currentRatings = normalizeRatings(currentRatingsPayload);
  const currentStock = {
    symbol: asDisplayText(symbol),
    name: asDisplayText(companyName) || asDisplayText(symbol),
    href: `/share-price/${String(symbol || "").toLowerCase()}`,
    technicalRating: currentRatings.technicalRating,
    fundamentalRating: currentRatings.fundamentalRating,
    finalRating: currentRatings.finalRating,
    marketCap: null,
    marketCapType: null,
    price,
  };
  if (!stocks.some((stock) => stock.symbol.trim().toLowerCase() === currentSymbol)) {
    stocks.push(currentStock);
  } else {
    const peerCurrentIndex = stocks.findIndex((stock) => stock.symbol.trim().toLowerCase() === currentSymbol);
    stocks[peerCurrentIndex] = { ...stocks[peerCurrentIndex], ...currentStock };
  }
  stocks.sort((a, b) => {
    const ratingA = Number(a.finalRating);
    const ratingB = Number(b.finalRating);
    const validA = Number.isFinite(ratingA);
    const validB = Number.isFinite(ratingB);
    if (validA !== validB) return validA ? -1 : 1;
    if (validA && ratingA !== ratingB) return ratingB - ratingA;
    return a.symbol.localeCompare(b.symbol);
  });
  const sortedCurrentIndex = stocks.findIndex((stock) => stock.symbol.trim().toLowerCase() === currentSymbol);
  const toRankLink = (stock, index) => stock?.symbol
    ? { rank: index + 1, href: stock.href }
    : null;
  const sectorRank = sortedCurrentIndex >= 0
    ? {
        current: sortedCurrentIndex + 1,
        total: stocks.length,
        previous: sortedCurrentIndex > 0 ? toRankLink(stocks[sortedCurrentIndex - 1], sortedCurrentIndex - 1) : null,
        next: sortedCurrentIndex < stocks.length - 1 ? toRankLink(stocks[sortedCurrentIndex + 1], sortedCurrentIndex + 1) : null,
      }
    : null;
  return { stocks, sectorRank };
}

function RelatedStocksSection({ stocks, sector }) {
  if (!stocks.length) return null;
  return (
    <section className="mt-4" aria-labelledby="related-stocks-heading">
      <RelatedStocksTable stocks={stocks} sector={sector} />
    </section>
  );
}

function RelatedStocksTable({ stocks, sector }) {
  return (
    <article className="border rounded-3 bg-body overflow-hidden position-relative">
      <div className="px-3 pt-3 pb-2">
        <h2 id="related-stocks-heading" className="h6 fw-bold mb-0 text-body-emphasis">
          {sector ? `Related Stocks - ${sector}` : "Related Stocks"}
        </h2>
      </div>
      <div className="table-responsive">
        <div className="position-relative" style={{ minWidth: 980 }}>
        <table className="table table-hover align-middle small mb-0" style={{ minWidth: 980, tableLayout: "fixed" }}>
          <colgroup>
            <col style={{ width: "21%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "20%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "11%" }} />
          </colgroup>
          <thead className="table-light">
            <tr>
              <th scope="col" className="px-3 py-3 text-nowrap">Stock</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">Price</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">Technical Rating</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">Fundamental Rating</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">Final Rating</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">M.Cap</th>
              <th scope="col" className="px-3 py-3 text-end text-nowrap">M.Cap Type</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock) => (
              <tr key={stock.symbol}>
                <th scope="row" className="px-3 py-2 fw-normal">
                  <Link href={stock.href} className="text-body text-decoration-none position-relative" style={{ zIndex: 3 }}>
                    <span className="d-block fw-semibold">{stock.symbol}</span>
                    <span className="small text-secondary">{stock.name}</span>
                  </Link>
                </th>
                <td className="px-3 py-2 text-end text-nowrap">{stock.price === null ? "--" : `₹${formatNumber(stock.price)}`}</td>
                {/* <td className="px-3 py-2 text-end text-nowrap"><LoginBlurredRating value={stock.technicalRating} /></td> */}
                <td className="px-3 py-2 text-end text-nowrap">{formatNumber(stock.technicalRating)}</td>
                {/* <td className="px-3 py-2 text-end text-nowrap"><LoginBlurredRating value={stock.fundamentalRating} /></td> */}
                <td className="px-3 py-2 text-end text-nowrap">{formatNumber(stock.fundamentalRating)}</td>
                <td className="px-3 py-2 text-end text-nowrap">{formatNumber(stock.finalRating)}</td>
                <td className="px-3 py-2 text-end text-nowrap">{formatNumber(stock.marketCap)}</td>
                <td className="px-3 py-2 text-end text-nowrap">{stock.marketCapType || "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      <div
        className="position-absolute"
        style={{ left: "21%", width: "79%", top: 48, bottom: 0, zIndex: 2 }}
      >
        {/* <ServerLoginRequiredSection
          centerLock
          className="h-100"
          label="Sign in to view stock ratings"
          message="Sign in to view technical and fundamental ratings."
          preview={<div className="w-100 h-100" />}
        > */}
          <span />
        {/* </ServerLoginRequiredSection> */}
      </div>
        </div>
      </div>
    </article>
  );
}

function LoginBlurredRating({ value }) {
  return (
    <ServerLoginRequiredSection
      centerLock={false}
      label="Sign in to view stock ratings"
      preview={<LockedValue>8.10</LockedValue>}
    >
      {formatNumber(value)}
    </ServerLoginRequiredSection>
  );
}

function StockOverviewCard({
  currentPrice,
  high,
  low,
  open,
  previousClose,
  slug,
  symbol,
  volume,
  weekHigh,
  weekLow,
}) {
  return (
    <article className="border rounded-3 bg-body p-3 h-100">
      <h2 className="fs-6 fw-bold mb-4 text-body-emphasis">
        {symbol || "Stock"} Overview
      </h2>

      <OverviewRange
        currentValue={currentPrice}
        leftLabel="Today's Low"
        leftNumber={low}
        leftValue={formatNumber(low)}
        rightLabel="Today's High"
        rightNumber={high}
        rightValue={formatNumber(high)}
      />

      <OverviewRange
        currentValue={currentPrice}
        leftLabel="52W Low"
        leftNumber={weekLow}
        leftValue={formatNumber(weekLow)}
        rightLabel="52W High"
        rightNumber={weekHigh}
        rightValue={formatNumber(weekHigh)}
      />
    </article>
  );
}

async function StockRatios({ ratiosPromise }) {
  return <KeyRatiosCard ratios={await ratiosPromise} />;
}

function KeyRatiosCard({ ratios, loading = false }) {
  return (
    <article className="border rounded-3 bg-body h-100 overflow-hidden d-flex flex-column">
      <div className="d-flex align-items-start justify-content-between gap-3 px-3 pt-3 pb-2 border-bottom flex-shrink-0">
        <div>
          <h2 className="fs-6 fw-bold mb-1 text-body-emphasis">Key Ratios</h2>
          <p className="small text-secondary mb-0">Latest available values</p>
        </div>
      </div>
      <div className="flex-grow-1" aria-busy={loading}>
        <div className="row g-2 h-100 align-content-stretch p-3">
          {ratios.map((row, index) => (
            <div className="col-6" key={row.label}>
              <div
                className={`h-100 d-flex flex-column justify-content-center gap-1 rounded-2 px-3 py-2 ${
                  index % 2 === 0 ? "bg-body-tertiary" : "bg-body-secondary bg-opacity-25"
                }`}
              >
                <small
                  className="d-block  text-body-secondary fw-normal"
                  style={{ letterSpacing: "1.2px" }}
                >
                  {row.displayLabel || row.label}
                </small>
                <strong className="fw-normal text-body-emphasis text-nowrap">
                  {loading ? <span className="skeleton d-block w-50">&nbsp;</span> : row.value}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

function OverviewMetric({ label, value }) {
  return (
    <div className="col-4 col-sm-4">
      <span className="d-block text-secondary mb-1">{label}</span>
      <strong className="fw-normal">{value}</strong>
    </div>
  );
}

function OverviewRange({
  currentValue,
  leftLabel,
  leftNumber,
  leftValue,
  rightLabel,
  rightNumber,
  rightValue,
}) {
  const rangeStart = Number(leftNumber);
  const rangeEnd = Number(rightNumber);
  const livePrice = Number(currentValue);
  const markerPosition =
    Number.isFinite(rangeStart) &&
    Number.isFinite(rangeEnd) &&
    Number.isFinite(livePrice) &&
    rangeEnd > rangeStart
      ? Math.min(
          100,
          Math.max(
            0,
            ((livePrice - rangeStart) / (rangeEnd - rangeStart)) * 100,
          ),
        )
      : 50;

  return (
    <div className="mt-4">
      <div className="d-flex justify-content-between small text-secondary">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
      <div className="d-flex align-items-center gap-2 mt-1">
        <strong
          className="fw-normal text-nowrap"
          style={{ minWidth: "max-content" }}
        >
          {leftValue}
        </strong>
        <div
          className="position-relative flex-grow-1 border-top border-2 border-primary"
          style={{ minWidth: 80 }}
        >
          <span
            className="position-absolute top-0 translate-middle"
            style={{ left: `${markerPosition}%` }}
          >
            <i
              className="fa-solid fa-caret-up text-body-emphasis"
              aria-hidden="true"
            />
          </span>
        </div>
        <strong
          className="fw-normal ms-auto text-nowrap"
          style={{ minWidth: "max-content" }}
        >
          {rightValue}
        </strong>
      </div>
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="mt-3 mt-lg-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">{title}</h2>
      {children}
    </section>
  );
}

function RatingBreakdownSection({ ratings }) {
  const source = getRatingsSource(ratings);
  const fundamental = buildRatingBreakdown(source?.fundamental);
  const technical = buildRatingBreakdown(source?.technical);

  if (!fundamental.rows.length && !technical.rows.length) {
    return null;
  }

  return (
    <section className="mt-3 mt-lg-4" id="stock-analysis">
      {/* <ServerLoginRequiredSection
        label="Sign in to view Fundamental and technical breakdown"
        message="Sign in to view the stock's fundamental and technical analysis."
        preview={
          <RatingBreakdownTabs
            locked
            fundamental={toLockedBreakdown(fundamental)}
            technical={toLockedBreakdown(technical)}
          />
        }
      > */}
        <RatingBreakdownTabs fundamental={fundamental} technical={technical} />
      {/* </ServerLoginRequiredSection> */}
    </section>
  );
}

function getRatingsSource(payload) {
  const source = payload?.data?.data || payload?.data || payload || {};

  return source?.ratings || source?.rating || source;
}

function StockAnalysisSection({
  coCode,
  companyName,
  lastUpdated,
  quote,
  symbol,
}) {
  const technicals = buildPivotRows(quote);
  const price = getNumber(quote, ["Price", "price"]);
  const priceDiff = getNumber(quote, ["PriceDiff", "Pricediff", "priceDiff"]);
  const changePercent = getNumber(quote, ["change", "Change"]);
  const isPositive = (priceDiff ?? changePercent ?? 0) >= 0;

  const technicalRows = technicals.map((row) => ({
    ...row,
    levelClass:
      row.type === "resistance"
        ? "text-danger py-2 text-center"
        : row.type === "support"
          ? "text-success py-2 text-center"
          : "py-2 text-center",
    value0: formatPivotCell(row.values[0]),
    value1: formatPivotCell(row.values[1]),
    value2: formatPivotCell(row.values[2]),
    value3: formatPivotCell(row.values[3]),
    value4: formatPivotCell(row.values[4]),
    valueClass: `py-2 text-center ${row.className}`,
  }));

  // Pivots come from the quote and stay in the server HTML; the price zones
  // and indicator tables load after the page (see stock-analysis-client.jsx).
  const pivot = technicals.length ? (
    <article
      key="pivot-table"
      className="border rounded-3 bg-body h-100 overflow-hidden"
    >
      <div className="px-3 pt-3 pb-2">
        <h3 className="fs-6 fw-bold mb-1 text-body-emphasis">
          {symbol || "Stock"} Intraday Support Resistance
        </h3>
        <span className=" text-secondary d-flex flex-wrap align-items-baseline gap-2 mb-0">
          <span className="fs-6 fw-semibold text-body-emphasis mb-0">
            {formatPivotNumber(price)}
          </span>
          <span
            className={`mb-0 small ${
              isPositive
                ? "text-success fw-semibold"
                : "text-danger fw-semibold"
            }`}
          >
            ({formatPercent(changePercent)}){" "}
            {formatPivotNumber(priceDiff)}
          </span>
          <p className="text-secondary mb-0 small">
            As on {formatDateTime(lastUpdated)}
          </p>
        </span>
      </div>
      <CommonTable
        columns={[
          {
            key: "level",
            title: "Pivots",
            cellTag: "th",
            headerClassName: "py-3 text-center ",
            cellClassNameKey: "levelClass",
          },
          ...[
            "Classic",
            "Fibonacci",
            "Camarilla",
            "Woodie's",
            "Demark's",
          ].map((title, index) => ({
            key: `value${index}`,
            title,
            headerClassName: "py-3 text-center",
            cellClassNameKey: "valueClass",
          })),
        ]}
        data={technicalRows}
        compactMobile={false}
        tableClassName="small screener-stock-table table-striped table-borderless"
        containerClassName="border-0 rounded-0"
      />
    </article>
  ) : null;

  return (
    <StockAnalysisClient
      coCode={coCode}
      companyName={companyName}
      pivot={pivot}
      symbol={symbol}
    />
  );
}



function HistoryPlaceholder() {
  return (
    <div className="row gy-3 gx-3" data-section-placeholder="true" aria-busy="true">
      <div className="col-12 col-lg-6">
        <div className="skeleton rounded-3" style={{ height: 530 }} />
      </div>
      <div className="col-12 col-lg-6">
        <div className="skeleton rounded-3" style={{ height: 550 }} />
      </div>
    </div>
  );
}

async function PriceHistorySection({ historyPromise, slug, symbol }) {
  const rows = buildPriceHistoryRows(await historyPromise);
  const tableRows = rows.slice(0, 10).map((row) => ({
    ...row,
    date: formatDate(row.dateValue),
    shortDate: formatShortTileDate(row.dateValue),
    changeClass: `px-3 py-2 text-end text-nowrap ${getSignalClass(row.changePercent)}`,
    changeDisplay: formatSignedPercent(row.changePercent),
    highDisplay: formatNumber(row.highValue),
    lowDisplay: formatNumber(row.lowValue),
    openDisplay: formatNumber(row.openValue),
    priceDisplay: formatNumber(row.priceValue),
    volumeDisplay: formatNumber(row.volumeValue),
  }));
  const returnCards = buildHistoricalReturnCards(rows);
  // The range slider runs oldest to newest. Keep the original date strings
  // for local display and avoid sorting or copying five years of data on mount.
  const calculatorRows = rows.map(({ dateValue, priceValue }) => [dateValue, priceValue]).reverse();
  const historyColumns = [
    {
      key: "date",
      title: "Date",
      headerClassName: "px-3 py-3 text-nowrap",
      cellClassName: "px-3 py-2 text-nowrap",
    },
    {
      key: "priceDisplay",
      title: "Price (Rs)",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassName: "px-3 py-2 text-end text-nowrap",
    },
    {
      key: "changeDisplay",
      title: "Change %",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassNameKey: "changeClass",
    },
    {
      key: "volumeDisplay",
      title: "Volume",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassName: "px-3 py-2 text-end text-nowrap",
    },
    {
      key: "openDisplay",
      title: "Open (Rs)",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassName: "px-3 py-2 text-end text-nowrap",
    },
    {
      key: "highDisplay",
      title: "High (Rs)",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassName: "px-3 py-2 text-end text-nowrap",
    },
    {
      key: "lowDisplay",
      title: "Low (Rs)",
      headerClassName: "px-3 py-3 text-end text-nowrap",
      cellClassName: "px-3 py-2 text-end text-nowrap",
    },
  ];

  return (
      <div className="row gy-3 gx-3">
        <div className="col-12 col-lg-6 d-flex">
          <div className="border rounded-3 bg-body h-100 overflow-hidden w-100">
            <div className="border-bottom px-3 py-3">
              <h3 className="fs-6 fw-bold mb-0 text-body-emphasis d-none d-lg-block">
                Return Calculator
              </h3>
              <h3 className="fs-6 fw-bold mb-0 text-body-emphasis d-flex d-lg-none align-items-center gap-2">
                {/* <span className="d-inline-flex align-items-center justify-content-center rounded-2 bg-primary-subtle text-primary p-1">
                  <i className="fa-solid fa-chart-line small" aria-hidden="true" />
                </span> */}
                Return Calculator & Historical Returns
              </h3>
            </div>
            <div className="p-3">
              <StockReturnCalculator
                rows={calculatorRows}
                symbol={symbol}
              />
            </div>
            <div>
              <div className="px-3 pt-3 pb-2 d-none d-lg-block">
                <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">
                  Historical Returns
                </h3>
              </div>
              <div>
                <div className="row g-2 p-2 d-none d-lg-flex">
                  {returnCards.map((card) => (
                    <div className="col-4" key={card.label}>
                      <div
                        className={`h-100 rounded-2 px-3 py-2 ${getReturnBgClass(
                          card.value,
                        )}`}
                      >
                        <span className="d-block small text-secondary text-uppercase mb-1">
                          {card.label}
                        </span>

                        <strong
                          className={`d-block fs-6 ${getReturnTextClass(
                            card.value,
                          )}`}
                        >
                          {formatSignedPercent(card.value)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="row g-2 p-2 d-lg-none">
                  {returnCards.map((card) => (
                    <div className="col-4" key={card.label}>
                      <div
                        className={`h-100 rounded-2 px-2 py-2 text-center ${getReturnBgClass(
                          card.value,
                        )}`}
                      >
                        <span className="d-block small text-body-secondary text-uppercase mb-1">
                          {card.label}
                        </span>
                        <strong
                          className={`d-block small ${getReturnTextClass(
                            card.value,
                          )}`}
                        >
                          {formatSignedPercent(card.value)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6 d-flex">
          <div className="border rounded-3 bg-body h-100 overflow-hidden w-100">
            <HistoricalDataViewToggle
              columns={historyColumns}
              rows={tableRows}
              fullDataHref={`/historical-data/${slug}`}
            />
          </div>
        </div>
      </div>
  );
}

function buildSharePriceBreadcrumbs(slug, symbol) {
  const label = toBreadcrumbStockLabel(symbol || slug);

  return [
    { label: "Home", href: "/" },
    { label: "Share Price", href: "/share-price" },
    { label, href: `/share-price/${slug}` },
  ];
}

function toBreadcrumbStockLabel(value) {
  const text = String(value || "").trim();

  if (!text) {
    return "Stock";
  }

  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function DataSection({ id, title, rows }) {
  const data = Array.isArray(rows) ? rows.slice(0, 8) : [];
  const keys = getDisplayKeys(data);
  const tableRows = data.map((row, index) => ({
    id: index,
    ...keys.reduce((values, key) => {
      values[key] = formatCell(row[key]);
      return values;
    }, {}),
  }));

  if (!data.length || !keys.length) {
    return (
      <Section id={id} title={title}>
        <div className="border rounded-3 bg-body p-4 text-center text-secondary">
          Data is currently unavailable.
        </div>
      </Section>
    );
  }

  return (
    <Section id={id} title={title}>
      <CommonTable
        columns={keys.map((key) => ({
          key,
          title: titleFromKey(key),
          headerClassName: "p-3 small text-nowrap",
          cellClassName: "p-3 text-nowrap",
        }))}
        data={tableRows}
        compactMobile={false}
        tableClassName="small"
      />
    </Section>
  );
}

function CompanyDetails({ rows, fallback, management }) {
  const detail = Array.isArray(rows) && rows.length ? rows[0] : fallback;
  const registeredOfficeRows = buildRegisteredOfficeRows(detail);
  const registrarRows = buildRegistrarRows(detail);
  const managementRows = buildManagementRows(management);

  if (
    !registeredOfficeRows.length &&
    !registrarRows.length &&
    !managementRows.length
  ) {
    return (
      <div className="border rounded-3 bg-body p-4 text-center text-secondary">
        Company details are currently unavailable.
      </div>
    );
  }

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-4">
        <CompanyDetailCard title="Registered Office">
          <CompanyDetailRows rows={registeredOfficeRows} />
        </CompanyDetailCard>
      </div>
      <div className="col-12 col-lg-4">
        <CompanyDetailCard title="Registrars">
          <CompanyDetailRows rows={registrarRows} />
        </CompanyDetailCard>
      </div>
      <div className="col-12 col-lg-4">
        <CompanyDetailCard title="Management">
          <ManagementDetailsTable rows={managementRows} />
        </CompanyDetailCard>
      </div>
    </div>
  );
}

function CompanyDetailCard({ children, title }) {
  return (
    <article className="border rounded-3 bg-body h-100 d-flex flex-column overflow-hidden">
      <div className="px-3 pt-3 pb-2 flex-shrink-0">
        <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">{title}</h3>
      </div>
      <div className="flex-grow-1 overflow-auto" style={{ maxHeight: 330 }}>
        {children}
      </div>
    </article>
  );
}

function CompanyDetailRows({ rows }) {
  if (!rows.length) {
    return (
      <div className="p-3 small text-secondary">
        Data is currently unavailable.
      </div>
    );
  }

  return (
    <CommonTable
      columns={[
        {
          key: "label",
          title: "Field",
          cellTag: "th",
          cellClassName: "px-2 py-2 text-nowrap fw-normal text-body-emphasis",
        },
        {
          key: "value",
          title: "Value",
          cellClassName: "px-2 py-2 text-secondary",
        },
      ]}
      data={rows}
      compactMobile={false}
      containerClassName="border-0 rounded-0"
      tableClassName="small"
    />
  );
}

function ManagementDetailsTable({ rows }) {
  if (!rows.length) {
    return (
      <div className="p-3 small text-secondary">
        Data is currently unavailable.
      </div>
    );
  }

  return (
    <CommonTable
      columns={[
        {
          key: "name",
          title: "Name",
          cellClassName: "px-2 py-2 text-secondary",
        },
        {
          key: "designation",
          title: "Designation",
          cellClassName: "px-2 py-2 text-secondary",
        },
      ]}
      data={rows}
      compactMobile={false}
      containerClassName="border-0 rounded-0"
      tableClassName="small"
    />
  );
}

function buildRegisteredOfficeRows(detail) {
  return compactDetailRows([
    [
      "Address",
      joinCompanyDetailParts([
        getValue(detail, ["REGADD1", "regadd1"]),
        getValue(detail, ["REGADD2", "regadd2"]),
        getValue(detail, ["REGADD3", "regadd3"]),
        getValue(detail, ["REGADD4", "regadd4"]),
      ]),
    ],
    ["City", getValue(detail, ["REGDIST", "regdist", "City", "city"])],
    ["State", getValue(detail, ["REGSTATE", "regstate", "State", "state"])],
    [
      "Pin Code",
      cleanCompanyDetailNumber(getValue(detail, ["REGPIN", "regpin"])),
    ],
    [
      "Tel. No.",
      joinCompanyDetailParts([
        getValue(detail, ["TEL1", "tel1"]),
        getValue(detail, ["TEL2", "tel2"]),
      ]),
    ],
    [
      "Fax. No.",
      joinCompanyDetailParts([
        getValue(detail, ["FAX1", "fax1"]),
        getValue(detail, ["FAX2", "fax2"]),
      ]),
    ],
    ["Email", getValue(detail, ["EMAIL", "email"])],
    ["Internet", getValue(detail, ["INTERNET", "internet"])],
  ]);
}

function buildRegistrarRows(detail) {
  return compactDetailRows([
    ["Name", getValue(detail, ["REG_NAME", "reg_name"])],
    [
      "Address",
      joinCompanyDetailParts([
        getValue(detail, ["REG_ADD1", "reg_add1"]),
        getValue(detail, ["REG_ADD2", "reg_add2"]),
        getValue(detail, ["REG_ADD3", "reg_add3"]),
        getValue(detail, ["REG_ADD4", "reg_add4"]),
      ]),
    ],
    ["Tel. No.", getValue(detail, ["REG_TEL", "reg_tel"])],
    ["Fax. No", getValue(detail, ["REG_FAX", "reg_fax"])],
    ["Email", getValue(detail, ["REG_EMAIL", "reg_email"])],
    ["Internet", getValue(detail, ["REG_INTERNET", "reg_internet"])],
    ["Group", getValue(detail, ["FLAG", "flag"])],
  ]);
}

function buildManagementRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      designation: String(
        getValue(row, ["dir_desg", "DIR_DESG", "Designation", "designation"]) ||
          "",
      ).trim(),
      name: String(
        getValue(row, ["dir_name", "DIR_NAME", "Name", "name"]) || "",
      ).trim(),
      sort: Number(getValue(row, ["slno", "SLNO", "sort"]) || 0),
    }))
    .filter((row) => row.name || row.designation)
    .sort((a, b) => a.sort - b.sort);
}

function compactDetailRows(rows) {
  return rows
    .map(([label, value]) => ({
      label,
      value: String(value || "").trim(),
    }))
    .filter((row) => row.value);
}

function joinCompanyDetailParts(parts) {
  return parts
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");
}

function cleanCompanyDetailNumber(value) {
  const text = String(value || "").trim();

  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

const ratioFieldDefinitions = [
  {
    label: "Market Cap",
    displayLabel: "Market Cap (Cr)",
    keys: [
      "Market_Cap",
      "MarketCap",
      "marketCap",
      "MCAP",
      "MCap",
      "Mcap",
      "mcap",
      "MKTCap",
      "nsemcap",
      "BSECAP",
    ],
  },
  {
    label: "PE",
    keys: [
      "PE_TTM",
      "PE",
      "pe",
      "P_E",
      "PERatio",
      "PE_Ratio",
      "TTMPE",
      "TTM_PE",
    ],
  },
  {
    label: "P/B",
    keys: ["PB", "pb", "P_B", "PBRatio", "PB_Ratio", "PriceToBook"],
  },
  {
    label: "ROE",
    keys: ["ROE", "roe", "Roe", "ReturnOnEquity", "Return_On_Equity"],
  },
  {
    label: "EPS",
    keys: ["EPS_TTM", "EPS", "eps", "Eps", "TTMEPS", "TTM_EPS"],
  },
  {
    label: "Dividend Yield",
    displayLabel: "Div. Yield",
    keys: [
      "DividendYield",
      "Dividend_Yield",
      "DivYield",
      "DIVYIELD",
      "dividendYield",
      "divyield",
    ],
  },
  {
    label: "Face Value",
    keys: ["FaceValue", "Face_Value", "FV", "fv", "faceValue"],
  },
  // {
  //   label: "Ebitda Growth",
  //   keys: [
  //     "QtrEbitdaGrowth",
  //     "EbitdaGrowth",
  //     "EBITDAGrowth",
  //     "EBITDA_Growth",
  //     "ebitdaGrowth",
  //   ],
  // },
  {
    label: "Debt/Equity",
    keys: [
      "DebttoEquity",
      "DebtEquity",
      "Debt_Equity",
      "DebtToEquity",
      "DE",
      "debtEquity",
    ],
  },
];

function buildRatioRows(rows) {
  const row = Array.isArray(rows) && rows.length ? rows[0] : {};
  const keyRatioLabels = [
    "Market Cap",
    "PE",
    "P/B",
    "ROE",
    "EPS",
    "Dividend Yield",
    "Face Value",
    "Debt/Equity",
  ];

  return keyRatioLabels.map((ratioLabel) => {
    const definition = ratioFieldDefinitions.find(
      ({ label }) => label === ratioLabel,
    );

    return {
      displayLabel: definition?.displayLabel,
      label: definition?.label || ratioLabel,
      value: formatRatioValue(
        ratioLabel === "Market Cap"
          ? getPositiveRatioValue(row, definition?.keys || [])
          : getValue(row, definition?.keys || []),
        ratioLabel,
      ),
    };
  });
}

function getPositiveRatioValue(source, keys) {
  for (const key of keys) {
    const value = source?.[key];
    if (value === null || value === undefined || value === "") continue;

    const number = Number(String(value).replace(/,/g, ""));
    if (Number.isFinite(number) && number > 0) return value;
  }

  return "";
}


function buildPriceHistoryRows(rows) {
  const sortedRows = (Array.isArray(rows) ? rows : [])
    .map((row, index) => {
      const dateValue = getValue(row, ["upd_Date", "Upd_Date", "date", "Date"]);
      const priceValue = getNumber(row, ["price", "Price", "close", "Close"]);
      const volumeValue = getNumber(row, ["volume", "Volume", "VOL"]) || 0;

      return {
        id: `${dateValue}-${index}`,
        dateValue,
        timestamp: Date.parse(dateValue),
        priceValue,
        volumeValue,
        volumeCr: volumeValue / 10000000,
        openValue: getNumber(row, ["Open", "open"]),
        highValue: getNumber(row, ["High", "high"]),
        lowValue: getNumber(row, ["Low", "low"]),
      };
    })
    .filter((row) => row.dateValue && Number.isFinite(row.priceValue))
    .sort((a, b) => b.timestamp - a.timestamp);

  return sortedRows.map((row, index) => {
    const previous = sortedRows[index + 1];
    const changePercent =
      previous?.priceValue && previous.priceValue !== 0
        ? ((row.priceValue - previous.priceValue) / previous.priceValue) * 100
        : null;

    return {
      ...row,
      changePercent,
    };
  });
}

function buildHistoricalReturnCards(sortedRows) {
  const latest = sortedRows[0];
  const periods = [
    ["1 Month", 1],
    ["3 Months", 3],
    ["6 Months", 6],
    ["1 Year", 12],
    ["3 Years", 36],
    ["5 Years", 60],
  ];

  if (!latest) {
    return periods.map(([label]) => ({ label, value: null }));
  }

  return periods.map(([label, months]) => {
    const targetDate = new Date(latest.dateValue);
    targetDate.setMonth(targetDate.getMonth() - months);
    const periodRow =
      sortedRows.find((row) => row.timestamp <= targetDate.getTime()) ||
      sortedRows[sortedRows.length - 1];
    const startPrice = Number(periodRow?.priceValue);
    const latestPrice = Number(latest.priceValue);
    const value =
      Number.isFinite(startPrice) &&
      startPrice > 0 &&
      Number.isFinite(latestPrice)
        ? ((latestPrice - startPrice) / startPrice) * 100
        : null;

    return { label, value };
  });
}

function getReturnTextClass(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "text-secondary";
  }

  return number >= 0 ? "text-success" : "text-danger";
}

function getReturnBgClass(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "bg-body-tertiary";
  }

  return number >= 0 ? "bg-success-subtle" : "bg-danger-subtle";
}

function getPrimaryExchange(nseQuote, bseQuote) {
  if (hasUsableQuote(nseQuote)) {
    return "nse";
  }

  if (hasUsableQuote(bseQuote)) {
    return "bse";
  }

  return "nse";
}

function buildFaq({ companyName, price, ratios, quote, lastUpdated }) {
  const pe = ratios.find((item) => item.label === "PE")?.value || "--";
  const pb = ratios.find((item) => item.label === "P/B")?.value || "--";
  const eps = ratios.find((item) => item.label === "EPS")?.value || "--";
  const roe = ratios.find((item) => item.label === "ROE")?.value || "--";
  const marketCap =
    ratios.find((item) => item.label === "Market Cap")?.value || "--";

  return [
    {
      question: `What is the share price of ${companyName}?`,
      answer: `As of ${formatDateTime(lastUpdated)}, ${companyName} share price is ${formatCurrency(price)}.`,
    },
    {
      question: `What is the PE and PB ratio of ${companyName}?`,
      answer: `The PE and PB ratio of ${companyName} stands at ${pe} and ${pb} respectively.`,
    },
    {
      question: `What is the 52 week high and low of ${companyName}?`,
      answer: `The 52 week high is ${formatNumber(getNumber(quote, ["HI_52_WK"]))} and 52 week low is ${formatNumber(getNumber(quote, ["LO_52_WK"]))}.`,
    },
    {
      question: `What is the EPS and ROE of ${companyName}?`,
      answer: `${companyName} has an EPS of ${eps} and ROE of ${roe}.`,
    },
    {
      question: `What is the market cap of ${companyName}?`,
      answer: `The market cap of ${companyName} is ${marketCap}.`,
    },
  ];
}

function normalizeRatings(payload) {
  const source = getRatingsSource(payload);

  return {
    companyName: asDisplayText(getValue(source, ["companyName"])),
    sectorName: asDisplayText(getValue(source, ["sectorName"])),
    symbol: asDisplayText(getValue(source, ["symbol"])),
    finalRating: getNumber(source?.final, ["rating", "rawRating"]),
    fundamentalRating: getNumber(source?.fundamental, ["rating", "rawRating"]),
    technicalRating: getNumber(source?.technical, ["rating", "rawRating"]),
  };
}

function buildRatingBreakdown(section) {
  const rows = Array.isArray(section?.breakdown?.pillars)
    ? buildRatingPillarRows(section.breakdown.pillars)
    : buildRatingScoreRows(section?.scores);

  return {
    rating: Number(section?.rating ?? section?.rawRating),
    rows: rows.filter(
      (row) =>
        row.label &&
        Number.isFinite(row.score) &&
        Number.isFinite(row.max) &&
        row.max > 0,
    ),
  };
}

// Keep only row labels for the locked preview; scores and descriptions stay out
function toLockedBreakdown(breakdown) {
  return {
    rating: null,
    rows: breakdown.rows.map((row) => ({ id: row.id, label: row.label })),
  };
}

function buildRatingPillarRows(pillars) {
  return pillars.map((pillar) => ({
    id: asDisplayText(pillar.id),
    label: asDisplayText(pillar.label),
    desc: asDisplayText(pillar.desc || pillar.sub),
    score: Number(pillar.score),
    max: Number(pillar.max),
  }));
}

function buildRatingScoreRows(scores) {
  if (!scores || typeof scores !== "object") {
    return [];
  }

  return Object.entries(scores).map(([key, value]) => {
    const label = key
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

    return {
      id: key,
      label,
      desc: `${label} score`,
      score: Number(value),
      max: Number(value) > 1.5 ? 2 : 1.5,
    };
  });
}

function getScorePercent(score, max) {
  const safeScore = Number(score);
  const safeMax = Number(max);

  if (
    !Number.isFinite(safeScore) ||
    !Number.isFinite(safeMax) ||
    safeMax <= 0
  ) {
    return 0;
  }

  return Math.max(0, Math.min(100, (safeScore / safeMax) * 100));
}

function getScoreStatus(score, max) {
  const percent = getScorePercent(score, max);

  if (percent >= 80) {
    return { label: "Excellent", className: "text-success" };
  }

  if (percent >= 60) {
    return { label: "Good", className: "text-primary" };
  }

  if (percent >= 40) {
    return { label: "Average", className: "text-warning" };
  }

  return { label: "Poor", className: "text-danger" };
}









function buildPivotRows(quote) {
  const high = getNumber(quote, ["High_Price", "High", "high"]);
  const low = getNumber(quote, ["Low_Price", "Low", "low"]);
  const close = getNumber(quote, ["Oldprice", "OldPrice", "Price", "price"]);
  const open = getNumber(quote, ["open_Price", "Open_Price", "Open", "open"]);

  if (![high, low, close].every(Number.isFinite) || high <= low) {
    return [];
  }

  const range = high - low;
  const classicP = (high + low + close) / 3;
  const classic = {
    r4: null,
    r3: high + 2 * (classicP - low),
    r2: classicP + range,
    r1: 2 * classicP - low,
    p: classicP,
    s1: 2 * classicP - high,
    s2: classicP - range,
    s3: low - 2 * (high - classicP),
    s4: null,
  };
  const fibonacci = {
    r4: null,
    r3: classicP + range,
    r2: classicP + range * 0.618,
    r1: classicP + range * 0.382,
    p: classicP,
    s1: classicP - range * 0.382,
    s2: classicP - range * 0.618,
    s3: classicP - range,
    s4: null,
  };
  const camarilla = {
    r4: close + (range * 1.1) / 2,
    r3: close + (range * 1.1) / 4,
    r2: close + (range * 1.1) / 6,
    r1: close + (range * 1.1) / 12,
    p: classicP,
    s1: close - (range * 1.1) / 12,
    s2: close - (range * 1.1) / 6,
    s3: close - (range * 1.1) / 4,
    s4: close - (range * 1.1) / 2,
  };
  const woodieP = (high + low + 2 * close) / 4;
  const woodies = {
    r4: null,
    r3: null,
    r2: woodieP + range,
    r1: 2 * woodieP - low,
    p: woodieP,
    s1: 2 * woodieP - high,
    s2: woodieP - range,
    s3: null,
    s4: null,
  };
  const demarkX =
    Number.isFinite(open) && close < open
      ? high + 2 * low + close
      : Number.isFinite(open) && close > open
        ? 2 * high + low + close
        : high + low + 2 * close;
  const demarkP = demarkX / 4;
  const demarks = {
    r4: null,
    r3: null,
    r2: null,
    r1: demarkX / 2 - low,
    p: demarkP,
    s1: demarkX / 2 - high,
    s2: null,
    s3: null,
    s4: null,
  };

  return [
    ["R4", "resistance"],
    ["R3", "resistance"],
    ["R2", "resistance"],
    ["R1", "resistance"],
    ["P", "pivot"],
    ["S1", "support"],
    ["S2", "support"],
    ["S3", "support"],
    ["S4", "support"],
  ].map(([level, type]) => {
    const key = level.toLowerCase();

    return {
      level,
      type,
      className:
        type === "resistance"
          ? "text-danger py-2"
          : type === "support"
            ? "text-success py-2"
            : "py-2",
      values: [
        classic[key],
        fibonacci[key],
        camarilla[key],
        woodies[key],
        demarks[key],
      ],
    };
  });
}

function formatCompactRating(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toFixed(2).replace(/\.?0+$/, "");
}

function formatPillarScore(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

function getQuoteCompanyName(quote) {
  return getValue(quote, [
    "lname",
    "LNAME",
    "Lname",
    "CompLname",
    "co_name",
    "sc_name",
  ]);
}

function getValue(source, keys) {
  if (!source) {
    return "";
  }

  for (const key of keys) {
    const value = source[key];

    if (value !== undefined && value !== null && value !== "") {
      return asDisplayText(value);
    }
  }

  return "";
}

function getNumber(source, keys) {
  const value = getValue(source, keys);
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getDisplayKeys(rows) {
  const first = rows.find((row) => row && typeof row === "object");

  if (!first) {
    return [];
  }

  return Object.keys(first)
    .filter(
      (key) =>
        first[key] !== null && first[key] !== undefined && first[key] !== "",
    )
    .slice(0, 6);
}

function titleFromKey(key) {
  return String(key)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

function formatCell(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  if (Array.isArray(value)) {
    return value.map(asDisplayText).filter(Boolean).join(", ") || "--";
  }

  if (typeof value === "object") {
    return asDisplayText(value) || "--";
  }

  if (typeof value === "number") {
    return formatNumber(value);
  }

  return String(value);
}


function formatCurrency(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  return `Rs. ${formatNumber(value)}`;
}

// toLocale*String builds a new Intl formatter on every call (~0.1 ms each in
// Node); price history formats ~2,500 dates per render, so reuse formatters.
const twoDecimalFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fullDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const shortDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
});

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return twoDecimalFormatter.format(number);
}

function formatRatioValue(value, label) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return formatCell(value);
  }

  const minimumFractionDigits =
    label === "Face Value" || !Number.isInteger(number) ? 2 : 0;

  return number.toLocaleString("en-IN", {
    minimumFractionDigits,
    maximumFractionDigits: 2,
  });
}

function formatPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number.toFixed(2)}%`;
}

function formatReturnPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number.toFixed(2)}%`;
}

function formatSignedPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number >= 0 ? "+" : ""}${number.toFixed(2)}%`;
}


function getSignalClass(value) {
  const number = Number(value);

  if (!Number.isFinite(number) || number === 0) {
    return "text-secondary";
  }

  return number > 0 ? "text-success" : "text-danger";
}


function formatPivotCell(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return formatPivotNumber(value);
}

function formatPivotNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return twoDecimalFormatter.format(number);
}

function formatDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return fullDateFormatter.format(date);
}

function formatShortTileDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return shortDateFormatter.format(date);
}

function formatReturnDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return fullDateFormatter.format(date);
}

function formatDateTime(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(String(value).includes("T") ? value : `${value}+05:30`);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
