import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import InfoPopover from "../../../components/InfoPopover";
import { createRouteMetadata } from "../../route-metadata";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";
import { getRobots } from "../../../lib/seo-env";
import {
  getAdvanceDecline,
  getIndexConstituents,
  getIndianIndices,
} from "../../../lib/services/indices";
import { getMarketStocks } from "../../../lib/services/stocks";
import AdvanceDeclineHeatmap from "./advance-decline-heatmap";

export const revalidate = 0;

const routeMetadata = createRouteMetadata("/advance-decline-ratio");

const pageTitle = "Advance Decline Ratio: NSE & BSE Heatmap";
const fullTitle = `${pageTitle} | EquityPandit`;
const pageUrl = `${siteUrl}/advance-decline-ratio`;
const description =
  "Explore NSE and BSE market breadth with index advances, declines and a live constituent stock heatmap.";

export const metadata = {
  ...routeMetadata,
  title: pageTitle,
  description,
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/advance-decline-ratio",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: fullTitle,
    description,
    url: pageUrl,
    locale: "en_IN",
  },
  twitter: {
    ...routeMetadata.twitter,
    title: fullTitle,
    description,
  },
};

const numberOrNull = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

function defaultIndex(indices, exchange) {
  const rows = indices.filter(
    (index) => String(index.exchange).toUpperCase() === exchange,
  );
  const terms = exchange === "BSE" ? ["sensex"] : ["nifty 50"];
  return (
    rows.find((index) =>
      terms.some((term) => index.name.toLowerCase().includes(term)),
    ) ??
    rows[0] ??
    null
  );
}

export default async function AdvanceDeclineRatioPage({ searchParams }) {
  const query = await searchParams;
  const exchange =
    String(query?.exchange || "NSE").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const [indices, breadthByExchange] = await Promise.all([
    getIndianIndices().catch(() => []),
    Promise.all([
      getAdvanceDecline("NSE").catch(() => []),
      getAdvanceDecline("BSE").catch(() => []),
    ]),
  ]);

  const exchangeIndices = indices.filter(
    (index) => String(index.exchange).toUpperCase() === exchange,
  );
  const requestedSlug = String(query?.index || "").toLowerCase();
  const activeIndex =
    exchangeIndices.find((index) => slugify(index.name) === requestedSlug) ||
    defaultIndex(indices, exchange);

  let stocks = [];
  if (activeIndex?.coCode) {
    const firstPage = await getIndexConstituents({
      coCode: activeIndex.coCode,
      perPage: 100,
      currentPage: 1,
      timeoutMs: 8000,
    }).catch(() => ({ rows: [], meta: { totalPages: 0 } }));
    const additionalPages = await Promise.all(
      Array.from(
        { length: Math.max(0, (firstPage.meta?.totalPages || 1) - 1) },
        (_, index) =>
          getIndexConstituents({
            coCode: activeIndex.coCode,
            perPage: 100,
            currentPage: index + 2,
            timeoutMs: 8000,
          }),
      ),
    );
    const allRows = [
      ...(firstPage.rows || []),
      ...additionalPages.flatMap((page) => page.rows || []),
    ];

    stocks = await Promise.all(
      allRows.map(async (stock) => {
        if (!stock.coCode) return stock;
        const live =
          stock.marketData ??
          (
            await getMarketStocks({
              coCode: stock.coCode,
              perPage: 1,
              currentPage: 1,
              timeoutMs: 8000,
            }).catch(() => null)
          )?.data?.[0];
        return {
          ...stock,
          symbol: live?.symbol?.trim() || stock.symbol,
          price: numberOrNull(live?.price),
          change: numberOrNull(live?.diff),
          percent: numberOrNull(live?.chng),
          marketCap: numberOrNull(live?.mCap) ?? stock.marketCap,
        };
      }),
    );
  }

  const breadth = breadthByExchange[exchange === "NSE" ? 0 : 1] || [];
  const crumb = getBreadcrumbs("/advance-decline-ratio");
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const datasetId = `${pageUrl}#dataset`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: fullTitle,
      description,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      publisher: { "@id": `${siteUrl}/#organization` },
      breadcrumb: { "@id": breadcrumbId },
      mainEntity: { "@id": datasetId },
      about: [
        { "@type": "Thing", name: "NSE market breadth" },
        { "@type": "Thing", name: "BSE market breadth" },
        { "@type": "Thing", name: "Advancing and declining stocks" },
        { "@type": "Thing", name: "Index constituent heatmap" },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: crumb.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.label,
        item: item.href === "/" ? siteUrl : `${siteUrl}${item.href}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      "@id": datasetId,
      name: "NSE and BSE Advance Decline Market Data",
      description:
        "Index advances, declines and unchanged stocks with a constituent performance heatmap for NSE and BSE.",
      url: pageUrl,
      creator: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },
      license: `${siteUrl}/terms-and-conditions`,
      spatialCoverage: "India",
      keywords: [
        "advance decline ratio",
        "NSE market breadth",
        "BSE market breadth",
        "advancing stocks",
        "declining stocks",
        "index constituent heatmap",
      ],
      variableMeasured: [
        "Advancing stocks",
        "Declining stocks",
        "Unchanged stocks",
        "Index constituent performance",
        "Market capitalization",
      ],
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "text/html",
        contentUrl: pageUrl,
      },
    },
  ];

  return (
    <main id="main-content" className="route-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <div>
          <Breadcrumbs breadcrumbs={crumb} />
          <div className="d-flex align-items-center gap-1 mt-3 mb-2">
            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
              Advance Decline Ratio
            </h1>
            <InfoPopover description={description} />
          </div>
          <AdvanceDeclineHeatmap
            exchange={exchange}
            indices={exchangeIndices}
            breadth={breadth}
            activeIndex={activeIndex}
            stocks={stocks}
          />
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
