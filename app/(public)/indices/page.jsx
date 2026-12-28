import { createRouteMetadata } from "../../route-metadata";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";
// import { getExploreIndices } from "../../../lib/services/indices";
import { getIndianIndices } from "../../../lib/services/indices";
import { getRobots } from "../../../lib/seo-env";
import IndicesTable from "./indices-table";
import InfoPopover from "../../../components/InfoPopover";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const description =
  "Track live NSE and BSE benchmark, sector and thematic indices with current values, market changes, highs, lows and previous closes.";
const pageUrl = `${siteUrl}/indices`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "EquityPandit Media";
const routeMetadata = createRouteMetadata("/indices");

export const metadata = {
  ...routeMetadata,
  description,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  alternates: {
    ...routeMetadata.alternates,
    canonical: "/indices",
  },
  openGraph: {
    ...routeMetadata.openGraph,
    description,
    url: pageUrl,
    locale: "en_IN",
    images: [
      { url: pageImage, width: 192, height: 192, alt: routeMetadata.title },
    ],
  },
  twitter: {
    ...routeMetadata.twitter,
    description,
    images: [pageImage],
  },
};

export default async function IndicesPage({ searchParams }) {
  const query = await searchParams;
  // const indices = await getExploreIndices();
  const indices = await getIndianIndices();

  const initialExchange =
    String(query?.exchange || "").toLowerCase() === "bse" ? "BSE" : "NSE";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: "Indian Stock Market Indices: NSE & BSE Indices",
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
          item: pageUrl,
        },
      ],
    },

    mainEntity: {
      "@type": "ItemList",
      "@id": `${pageUrl}#itemlist`,
      name: "NSE and BSE Stock Market Indices",
      description:
        "Live NSE and BSE benchmark, sector and thematic indices with current values, market changes, highs, lows and previous closes.",
      numberOfItems: indices.length,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: indices.map((index, position) => ({
        "@type": "ListItem",
        position: position + 1,
        name: index.name,
        url: `${siteUrl}/indices/${toSlug(index.name)}`,
      })),
    },
  };

  return (
    <main
      id="main-content"
      className="route-main bg-white market-movers-mobile"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <BootstrapPageShell>
        <div className="seo-layout market-movers-page">
          <header className="row g-3 align-items-center mb-3">
            <div className="col-12 col-xl-4">
              <Breadcrumbs breadcrumbs={getBreadcrumbs("/indices")} />
              <div className="d-flex align-items-center gap-1">
                <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                  Indian Stock Market Indices
                </h1>
                <InfoPopover description={description} />
              </div>
            </div>
            <div className="col-12 col-xl-8">
              <HomeAdBanner format="leaderboard" />
            </div>
          </header>

          <IndicesTable indices={indices} initialExchange={initialExchange} />
          <div className="mt-4">
            <HomeAdBanner format="billboard" />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function toSlug(value) {
  return String(value || "index")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
