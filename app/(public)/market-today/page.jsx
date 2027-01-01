import { Suspense } from "react";
import Link from "next/link";
import nextDynamic from "next/dynamic";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";
import { formatMarketDate } from "../../../lib/utils/market-format";
import { getMarketTodayData } from "../../../lib/page-data/market-today";
import { createRouteMetadata } from "../../route-metadata";
import {
  MarketOverview,
  MarketRefreshButton,
  MarketRefreshProvider,
} from "../../../components/market-overview";
import InfoPopover from "../../../components/InfoPopover";
import {
  WatchlistLayout,
  WatchlistPhoneButton,
  WatchlistPopupButton,
} from "../../../components/watchlist-sidebar";

const MarketTodayMoversTable = nextDynamic(() =>
  import("./MarketTodayMoversTable").then((mod) => mod.MarketTodayMoversTable),
);
const MarketScanTables = nextDynamic(() =>
  import("./MarketScanTables").then((mod) => mod.MarketScanTables),
);

const routeMetadata = createRouteMetadata("/market-today");
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

const breadcrumbs = getBreadcrumbs("/market-today");
const pageUrl = `${siteUrl}/market-today`;
const pageTitle = "Stock Market Today: Nifty, Sensex & Market Breadth";
const pageDescription =
  "Today's Indian market: Nifty, Sensex, Bank Nifty, market breadth, top movers, 52-week highs and lows, and global cues.";

export const metadata = {
  ...routeMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  openGraph: {
    ...routeMetadata.openGraph,
    title: pageTitle,
    description: pageDescription,
  },
  twitter: {
    ...routeMetadata.twitter,
    title: pageTitle,
    description: pageDescription,
  },
};

export default function MarketTodayPage() {
  // Start both feeds once, without blocking the chart or the page shell.
  const market = getMarketTodayData();

  return (
    <main className="route-main bg-white">
      <Suspense fallback={null}>
        <MarketStructuredData market={market} />
      </Suspense>
      <BootstrapPageShell>
        <MarketRefreshProvider>
          <WatchlistLayout offsetSelectors={[".site-header"]}>
            <div className="row g-4 align-items-start seo-layout">
              <div className="col-xl-12">
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div className="overflow-hidden" style={{ minWidth: 0 }}>
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                  </div>
                  <WatchlistPhoneButton />
                </div>

                <div className="d-flex">
                  <WatchlistPopupButton />
                </div>

                <div className="d-flex align-items-center gap-2">
                  <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
                    Market Today
                  </h1>
                  <InfoPopover
                    description={`Live Indian market snapshot with indices, breadth, movers, highs, lows and global cues.`}
                  />
                </div>
                <div className="">
                  <p className="small text-secondary mb-0 d-inline-flex align-items-center gap-2">
                    <small>
                      Last Updated:{" "}
                      <Suspense fallback={<span>Loading...</span>}>
                        <UpdatedAt market={market} />
                      </Suspense>
                    </small>
                    <MarketRefreshButton />
                  </p>
                </div>
                <MarketOverview
                  aside={
                    <Suspense fallback={<SectorBreadth />}>
                      <MarketBreadth market={market} />
                    </Suspense>
                  }
                />
              </div>

              <div>
                <div className="market-today-banner">
                  <HomeAdBanner format="leaderboard" />
                </div>
                <MarketTodayMoversTable>
                  <HomeAdBanner format="wide" />
                  <MarketScanTables />
                </MarketTodayMoversTable>
                <section className="border rounded-3 p-3 p-md-4 mb-4">
                  <h2 className="h5 fw-bold mb-2 text-body-emphasis">
                    How to Read Market Today
                  </h2>
                  <p className="text-secondary mb-3">
                    Start with Nifty, Sensex and Bank Nifty to understand the
                    broad market direction, then compare market breadth with top
                    gainers, losers, 52-week highs and 52-week lows for
                    stock-level action.
                  </p>
                  <div className="d-flex flex-wrap gap-2">
                    <Link
                      prefetch={false}
                      className="btn btn-sm btn-outline-primary"
                      href="/fii-dii-data"
                    >
                      FII DII Data
                    </Link>
                    <Link
                      prefetch={false}
                      className="btn btn-sm btn-outline-primary"
                      href="/screener/top-gainers"
                    >
                      Top Gainers
                    </Link>
                    <Link
                      prefetch={false}
                      className="btn btn-sm btn-outline-primary"
                      href="/screener/top-losers"
                    >
                      Top Losers
                    </Link>
                    <Link
                      prefetch={false}
                      className="btn btn-sm btn-outline-primary"
                      href="/latest-news/markets"
                    >
                      Market News
                    </Link>
                  </div>
                </section>
              </div>
            </div>
          </WatchlistLayout>
        </MarketRefreshProvider>
      </BootstrapPageShell>
    </main>
  );
}

async function UpdatedAt({ market }) {
  const { updatedAt } = await market;
  const label = formatMarketDate(updatedAt || new Date().toISOString());
  return <span>{label === "--" ? "Just now" : label}</span>;
}

async function MarketStructuredData({ market }) {
  const data = getStructuredData(await market);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

async function MarketBreadth({ market }) {
  const { breadth } = await market;
  return <SectorBreadth rows={breadth.nseRows} />;
}

function SectorBreadth({ rows }) {
  const sectors = (rows || [])
    .filter((row) =>
      /nifty\s+(it|pharma|auto|fmcg|realty|metal)/i.test(row.name),
    )
    .slice(0, 6);

  return (
    <div className="mt-3" aria-label="Sector advance decline ratio">
      <h2 className="h5 fw-bold mb-1 mb-0 text-nowrap">
        <Link
          prefetch={false}
          href="/advance-decline-ratio"
          className="text-decoration-none text-body-emphasis title-link"
        >
          Advance decline ratio
          <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
        </Link>
      </h2>

      <section className="mt-2" aria-busy={!rows}>
        {!rows && (
          <div className="placeholder-glow" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="small py-2" key={i}>
                <span className="placeholder col-11 rounded-pill" />
              </div>
            ))}
          </div>
        )}
        {sectors.map((sector) => {
          const total = sector.advances + sector.declines;
          const advancingWidth =
            total > 0 ? (sector.advances / total) * 100 : 0;
          return (
            <div
              className="d-flex align-items-center gap-2 py-2"
              key={sector.name}
            >
              <span
                className="small text-body flex-shrink-0"
                style={{ width: "36%" }}
              >
                {sector.name}
              </span>
              <span
                className="small text-success text-end"
                style={{ width: "8%" }}
              >
                {sector.advances}
              </span>
              <div
                className="d-flex overflow-hidden rounded-pill flex-grow-1"
                style={{ height: 6 }}
                role="img"
                aria-label={`${sector.name}: ${sector.advances} advances, ${sector.declines} declines`}
              >
                <span
                  className="bg-success"
                  style={{ width: `${advancingWidth}%` }}
                />
                <span className="bg-danger flex-grow-1" />
              </div>
              <span className="small text-danger" style={{ width: "8%" }}>
                {sector.declines}
              </span>
            </div>
          );
        })}
        {rows && !sectors.length && (
          <p className="small text-secondary mb-0 p-2">
            Sector breadth is currently unavailable.
          </p>
        )}
      </section>
    </div>
  );
}

function getStructuredData(market) {
  const modifiedAt = toIsoDate(market.updatedAt);

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      name: pageTitle,
      description: pageDescription,
      url: pageUrl,
      inLanguage: "en-IN",
      dateModified: modifiedAt,
      isPartOf: {
        "@type": "WebSite",
        name: "EquityPandit",
        url: siteUrl,
      },
      breadcrumb: {
        "@id": `${pageUrl}#breadcrumb`,
      },
      mainEntity: {
        "@id": `${pageUrl}#dataset`,
      },
      about: [
        { "@type": "Thing", name: "Indian stock market" },
        { "@type": "Thing", name: "Nifty 50" },
        { "@type": "Thing", name: "Sensex" },
        { "@type": "Thing", name: "Market breadth" },
        { "@type": "Thing", name: "Top gainers and losers" },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: "How to Read Market Today",
      description:
        "Learn how to read Indian market direction by comparing headline indices, market breadth, top movers and 52-week highs and lows.",
      url: pageUrl,
      image: `${siteUrl}/images/brand/og-image.webp`,
      dateModified: modifiedAt,
      inLanguage: "en-IN",
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
      articleSection: "Indian Stock Market Guide",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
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
          name: "Market Today",
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      "@id": `${pageUrl}#dataset`,
      name: "Indian Stock Market Today Data",
      description:
        "Indian stock market snapshot covering headline indices, market breadth, top movers, high-low stocks and global market cues.",
      url: pageUrl,
      creator: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },
      license: `${siteUrl}/terms-and-conditions`,
      dateModified: modifiedAt,
      temporalCoverage: modifiedAt.slice(0, 10),
      spatialCoverage: "India",
      keywords: [
        "stock market today",
        "nifty today",
        "sensex today",
        "market breadth",
        "top gainers",
        "top losers",
      ],
      variableMeasured: [
        "Index level",
        "Price change",
        "Market breadth",
        "Top gainers",
        "Top losers",
        "52 week high low",
      ],
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "text/html",
        contentUrl: pageUrl,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${pageUrl}#headline-indices`,
      name: "Headline Indian Market Indices",
      numberOfItems: market.majorIndices.length,
      itemListElement: market.majorIndices.map((index, position) => ({
        "@type": "ListItem",
        position: position + 1,
        item: {
          "@type": "Observation",
          name: `${index.displayName || index.name} index snapshot`,
          observationDate: toIsoDate(index.updatedAt || market.updatedAt),
          measuredValue: {
            "@type": "PropertyValue",
            name: "Last price",
            value: cleanNumber(index.last),
          },
          additionalProperty: [
            {
              "@type": "PropertyValue",
              name: "Price change",
              value: cleanNumber(index.change),
            },
            {
              "@type": "PropertyValue",
              name: "Percentage change",
              value: cleanNumber(index.percent),
            },
          ],
        },
      })),
    },
  ];
}

function cleanNumber(value) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function toIsoDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return formatJsonLdDate(new Date());
  }

  return formatJsonLdDate(date);
}

function formatJsonLdDate(value) {
  return value.toISOString().replace(/\.\d{3}Z$/, "+00:00");
}
