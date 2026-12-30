import { notFound } from "next/navigation";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { indexCompanyLists, siteUrl } from "../../../../lib/routes";
import { getIndianIndices, getIndexConstituents } from "../../../../lib/services/indices";
import { createRouteMetadata } from "../../../route-metadata";
import IndexMovers from "./index-movers";

export const dynamic = "force-dynamic";

function resolveList(slug) {
  const list = indexCompanyLists.find((item) => item.path === `/list/${slug}`);
  if (!list) notFound();
  return list;
}

export async function generateMetadata({ params }) {
  return createRouteMetadata(resolveList((await params).slug).path);
}

async function loadStocks(coCode) {
  const fetchPage = (currentPage) =>
    getIndexConstituents({ coCode, currentPage, perPage: 100 });
  const { rows, meta } = await fetchPage(1);
  const remaining = await Promise.all(
    Array.from({ length: meta.totalPages - 1 }, (_, i) => fetchPage(i + 2)),
  );
  const stocks = rows.concat(...remaining.map((page) => page.rows));
  // Avoid publishing partial totals if a page could not be loaded.
  if (stocks.length < meta.totalRecords) return [];
  return stocks.map(({ id, name, symbol, bseCode, price, change, percent, weightage, sector }) => ({
    id, name, symbol, bseCode, price, change, percent, weightage, sector,
  }));
}

export default async function CompanyListPage({ params }) {
  const list = resolveList((await params).slug);
  const [indices, stocks] = await Promise.all([
    getIndianIndices(),
    loadStocks(list.coCode),
  ]);
  const quotes = indexCompanyLists.map((item) => {
    const quote = indices.find((index) => index.coCode === item.coCode);
    return {
      ...item,
      last: quote?.last,
      change: quote?.change,
      percent: quote?.percent,
      updatedAt: quote?.updatedAt,
    };
  });
  const pageUrl = `${siteUrl}${list.path}`;
  const pageTitle = `${list.name} Companies, Weightage & Index Contributors`;
  const pageDescription = `See which stocks are moving ${list.name} today. Compare share prices, daily changes, weightage, estimated point contributions and sector performance.`;
  const breadcrumbs = [
    ...getBreadcrumbs("/indices"),
    { label: `${list.name} Companies`, href: list.path },
  ];
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: pageTitle,
      description: pageDescription,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      breadcrumb: { "@id": breadcrumbId },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: `${siteUrl}${crumb.href === "/" ? "" : crumb.href}`,
      })),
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
        <div className="seo-layout market-movers-page">
          <Breadcrumbs breadcrumbs={breadcrumbs} />
          <IndexMovers key={list.path} path={list.path} quotes={quotes} stocks={stocks} />
        </div>
      </BootstrapPageShell>
    </main>
  );
}
