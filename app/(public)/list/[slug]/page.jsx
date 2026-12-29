import { notFound } from "next/navigation";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { BreadcrumbJsonLd } from "../../../../components/breadcrumb-json-ld";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { indexCompanyLists } from "../../../../lib/routes";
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
  const breadcrumbs = [
    ...getBreadcrumbs("/indices"),
    { label: `${list.name} Companies`, href: list.path },
  ];

  return (
    <main id="main-content" className="route-main">
      <BreadcrumbJsonLd breadcrumbs={breadcrumbs} />
      <BootstrapPageShell>
        <div className="seo-layout market-movers-page">
          <Breadcrumbs breadcrumbs={breadcrumbs} />
          <IndexMovers key={list.path} path={list.path} quotes={quotes} stocks={stocks} />
        </div>
      </BootstrapPageShell>
    </main>
  );
}
