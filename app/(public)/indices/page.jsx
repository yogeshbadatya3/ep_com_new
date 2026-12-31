import { createRouteMetadata } from "../../route-metadata";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";
import { getIndianIndices } from "../../../lib/services/indices";
import { getRobots } from "../../../lib/seo-env";
import IndicesTable from "./indices-table";
import InfoPopover from "../../../components/InfoPopover";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const description =
  "Track live NSE and BSE benchmark, sector and thematic indices with current values, market changes, highs, lows and previous closes.";
const pageUrl = `${siteUrl}/indices`;
const pageImage = `${siteUrl}/images/brand/og-image.webp`;
const publisherName = "EquityPandit Media";
const routeMetadata = createRouteMetadata("/indices");

const DISPLAYED_INDEX_NAMES = [
  "NIFTY 50",
  "BSE Sensex",
  "NIFTY Bank",
  "India Vix",
  "NIFTY IT",
  "Nifty Midcap Select",
  "NIFTY Private Bank",
  "NIFTY Metal",
  "NIFTY Smallcap 250",
  "NIFTY Pharma",
  "NIFTY PSU Bank",
  "NIFTY MIDCAP 150",
  "NIFTY Smallcap 100",
  "NIFTY Midcap 100",
  "NIFTY Auto",
  "Nifty Next 50",
  "Nifty FMCG",
  "Nifty Financial Services",
  "NIFTY Commodities",
  "BSE Midcap",
  "NIFTY Realty",
  "BSE Smallcap",
  "BSE Focused IT",
  "NIFTY 500",
  "Nifty Media Index",
  "NIFTY MIDCAP 50",
  "Nifty Total Market",
  "NIFTY 100",
  "BSE 100",
];

function normalizeIndexName(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

const INDEX_NAME_ALIASES = new Map([
  ["bsemidcapselect", "bsemidcap"],
  ["bsesmallcapselect", "bsesmallcap"],
  ["niftymedia", "niftymediaindex"],
]);

function getIndexNameKey(name) {
  const normalizedName = normalizeIndexName(name);
  return INDEX_NAME_ALIASES.get(normalizedName) || normalizedName;
}

const DISPLAYED_INDEX_KEYS = new Set(
  DISPLAYED_INDEX_NAMES.map(normalizeIndexName),
);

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
      { url: pageImage, width: 1200, height: 630, alt: routeMetadata.title },
    ],
  },
  twitter: {
    ...routeMetadata.twitter,
    description,
    images: [pageImage],
  },
};

export default async function IndicesPage() {
  // const indices = await getExploreIndices();
  const availableIndices = await getIndianIndices();
  const availableByName = new Map();

  for (const index of availableIndices) {
    const nameKey = getIndexNameKey(index.name);

    if (DISPLAYED_INDEX_KEYS.has(nameKey) && !availableByName.has(nameKey)) {
      availableByName.set(nameKey, index);
    }
  }

  const indices = DISPLAYED_INDEX_NAMES.map((name) => {
    const availableIndex = availableByName.get(normalizeIndexName(name));

    return (
      (availableIndex && { ...availableIndex, name }) || {
        name,
        exchange: name.toLowerCase().startsWith("bse") ? "BSE" : "NSE",
      }
    );
  });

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
        url: `${siteUrl}/indices/${toIndexRouteSlug(index.name)}`,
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
          <header className="mb-2">
            <Breadcrumbs breadcrumbs={getBreadcrumbs("/indices")} />
          </header>

          <IndicesTable
            indices={indices}
            title={
              <div className="d-flex align-items-center gap-1">
                <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                  Indian Stock Market Indices
                </h1>
                <InfoPopover description={description} />
              </div>
            }
          />
          <div className="mt-4">
            <HomeAdBanner format="billboard" placement="footer" />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function toIndexRouteSlug(value) {
  const slug = String(value || "index")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (slug === "bse-midcap") return "bse-midcap-select";
  if (slug === "bse-smallcap") return "bse-smallcap-select";
  if (slug === "nifty-media-index") return "nifty-media";
  return slug;
}
