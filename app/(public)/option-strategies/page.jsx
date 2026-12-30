import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { OptionStrategiesExplorer } from "../../../components/option-strategies-explorer";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";
import { createRouteMetadata } from "../../route-metadata";

export const revalidate = 0;

export const metadata = createRouteMetadata("/option-strategies");

const breadcrumbs = getBreadcrumbs("/option-strategies");
// Not on the live site, so this page has its own WebPage and breadcrumb
const pageUrl = `${siteUrl}/option-strategies`;
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${pageUrl}#webpage`,
  url: pageUrl,
  name: metadata.openGraph.title,
  description: metadata.description,
  inLanguage: "en-IN",
  isPartOf: { "@id": `${siteUrl}/#website` },
  publisher: { "@id": `${siteUrl}/#organization` },
  mainEntity: {
    "@type": "Article",
    "@id": `${pageUrl}#article`,
    headline: metadata.openGraph.title,
    description: metadata.description,
    url: pageUrl,
    image: `${siteUrl}/images/brand/favicon-192x192.png`,
    inLanguage: "en-IN",
    mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
    author: { "@id": `${siteUrl}/#organization` },
    publisher: { "@id": `${siteUrl}/#organization` },
    articleSection: "Options Strategy Guide",
  },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.href === "/" ? siteUrl : `${siteUrl}${item.href}`,
    })),
  },
};

export default function OptionStrategiesPage() {
  return (
    <main id="main-content" className="route-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell
        header={
          // Same dark header band as the screener / market movers pages
          <section className="text-white" style={{ backgroundColor: "#0B1D33" }}>
            <div className="container-fluid px-2 px-xl-4 py-3">
              <Breadcrumbs breadcrumbs={breadcrumbs} light className="mb-0" />
              <div className="d-flex align-items-center gap-2 mt-2">
                <h1 className="fs-6 fs-md-5 fw-bold lh-sm mb-0 text-white">
                  Option Strategies Guide
                </h1>
                <InfoPopover
                  description="Select a strategy to explore its payoff chart and detailed explanation."
                  className="text-white"
                />
              </div>
            </div>
          </section>
        }
      >
        <OptionStrategiesExplorer />
      </BootstrapPageShell>
    </main>
  );
}
