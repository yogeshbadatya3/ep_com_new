import Link from "next/link";

import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { CommonTableSearch } from "../../../components/CommonTable";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";
import {
  companyLetters,
  resolveRoute,
  routeToSlug,
  siteUrl,
} from "../../../lib/routes";
import { getCompanyMaster } from "../../../lib/services/stocks";
import { createRouteMetadata } from "../../route-metadata";
import { CompanyTable } from "./company-row";

const PAGE_PATH = "/companies";
const PAGE_URL = `${siteUrl}${PAGE_PATH}`;
const PAGE_TITLE = "NSE & BSE Listed Companies: Search the Stock Directory";
const PAGE_DESCRIPTION =
  "Browse NSE and BSE listed companies by name, symbol, BSE code or sector, then open a company page for share price details.";
const routeMetadata = createRouteMetadata(PAGE_PATH);

export const metadata = {
  ...routeMetadata,
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: {
    ...routeMetadata.alternates,
    canonical: PAGE_PATH,
  },
  openGraph: {
    ...routeMetadata.openGraph,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    locale: "en_IN",
  },
  twitter: {
    ...routeMetadata.twitter,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

const PAGE_SIZES = [10, 25, 50, 100];

function getPagination(query = {}, totalRecords = 0) {
  const requestedPerPage = Number(query.perPage);
  const perPage = PAGE_SIZES.includes(requestedPerPage)
    ? requestedPerPage
    : PAGE_SIZES[0];
  const totalPages = Math.max(1, Math.ceil(totalRecords / perPage));
  const requestedPage = Number(query.page);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, totalPages)
      : 1;

  return { page, perPage, totalPages, totalRecords };
}

function getStructuredData(breadcrumbs, companyCount) {
  const breadcrumbId = `${PAGE_URL}#breadcrumb`;
  const datasetId = `${PAGE_URL}#dataset`;

  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      inLanguage: "en-IN",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "EquityPandit",
        url: siteUrl,
      },
      breadcrumb: { "@id": breadcrumbId },
      mainEntity: { "@id": datasetId },
      about: [
        { "@type": "Thing", name: "NSE listed companies" },
        { "@type": "Thing", name: "BSE listed companies" },
        { "@type": "Thing", name: "Indian stock directory" },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: crumb.href === "/" ? siteUrl : `${siteUrl}${crumb.href}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      "@id": datasetId,
      name: "NSE and BSE Listed Companies Directory",
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      numberOfItems: companyCount,
      creator: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },
      license: `${siteUrl}/terms-and-conditions`,
      spatialCoverage: "India",
      keywords: [
        "NSE listed companies",
        "BSE listed companies",
        "Indian stock directory",
        "company symbols",
        "company sectors",
      ],
      variableMeasured: [
        "Company name",
        "NSE symbol",
        "BSE code",
        "BSE group",
        "Sector",
      ],
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "text/html",
        contentUrl: PAGE_URL,
      },
    },
  ];
}

// CompanyMaster sends 23 fields per company and these rows go to the browser,
// so only the fields shown in the table are kept.
function getTableRows(rows) {
  return rows
    .filter((company) => company.companyname)
    .map((company) => ({
      id: company.co_code,
      co_code: company.co_code,
      nsesymbol: company.nsesymbol,
      bsecode: company.bsecode,
      companyname: company.companyname,
      bsegroup: company.bsegroup,
      sectorname: company.sectorname,
    }))
    .sort((a, b) => a.companyname.localeCompare(b.companyname));
}

function getSearchTerm(query = {}) {
  const value = Array.isArray(query.q) ? query.q[0] : query.q;
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function getDistinctValues(companies, field) {
  return [
    ...new Set(companies.map((company) => company[field]).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
}

// ?sector can repeat (one per checked box); unknown values are ignored.
function getListParam(query = {}, key, options = []) {
  const values = Array.isArray(query[key]) ? query[key] : [query[key]];
  return [...new Set(values.filter((value) => options.includes(value)))];
}

// Checkbox list of values found among the given companies. Values with no
// matches are hidden unless they are checked.
function getFilterOptions(companies, options, selected, field) {
  const counts = new Map();
  companies.forEach((company) => {
    const value = company[field];
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  });

  return options
    .filter((value) => counts.has(value) || selected.includes(value))
    .map((value) => ({ value }));
}

// Current URL minus one value of one param (and ?page), for a filter chip.
// With no removeValue every value of that param is dropped.
function getHrefWithout(path, query, key, removeValue) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([name, value]) => {
    if (name === "page") return;
    (Array.isArray(value) ? value : [value]).forEach((item) => {
      if (
        item == null ||
        (name === key && (removeValue === undefined || item === removeValue))
      )
        return;
      params.append(name, item);
    });
  });

  const search = params.toString();
  return `${path}${search ? `?${search}` : ""}`;
}

// Case-insensitive match on name, NSE symbol, BSE code and sector.
function filterCompanies(companies, term) {
  if (!term) return companies;
  const needle = term.toLowerCase();

  return companies.filter((company) =>
    [
      company.companyname,
      company.nsesymbol,
      company.bsecode,
      company.sectorname,
    ].some(
      (field) => field != null && String(field).toLowerCase().includes(needle),
    ),
  );
}

export default async function CompaniesPage({ searchParams }) {
  const query = await searchParams;
  const allCompanies = getTableRows(await getCompanyMaster());
  const searchTerm = getSearchTerm(query);
  const sectorOptions = getDistinctValues(allCompanies, "sectorname");
  const sectors = getListParam(query, "sector", sectorOptions);
  const searchedCompanies = filterCompanies(allCompanies, searchTerm);
  const sectorFilterOptions = getFilterOptions(
    searchedCompanies,
    sectorOptions,
    sectors,
    "sectorname",
  );
  const companies = searchedCompanies.filter(
    (company) => !sectors.length || sectors.includes(company.sectorname),
  );
  // Chips above the table: the search term first, then each checked sector.
  const activeFilters = [
    ...(searchTerm
      ? [{ key: "q", value: undefined, label: `"${searchTerm}"` }]
      : []),
    ...sectors.map((value) => ({ key: "sector", value, label: value })),
  ];
  const pagination = getPagination(query, companies.length);
  const offset = (pagination.page - 1) * pagination.perPage;
  const visibleCompanies = companies.slice(offset, offset + pagination.perPage);
  const breadcrumbs = getBreadcrumbs(PAGE_PATH);
  const structuredData = getStructuredData(breadcrumbs, allCompanies.length);

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <div className="row g-4 align-items-start">
          <div className="col-12">
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            {/* Icon sits inside the h1 so on a wrapped phone title it follows
                the last word instead of being pushed to the far edge */}
            <h1
              className="fs-3 fw-bold lh-sm mb-3 text-body-emphasis"
              // Scales down on phones so the title fits on one line; caps at
              // the fs-3 desktop size (1.75rem)
            >
              NSE & BSE Listed{" "}
              <span className="text-nowrap">
                Companies
                <InfoPopover
                  className="text-secondary fs-6 align-middle"
                  description={
                    resolveRoute(routeToSlug(PAGE_PATH))?.description
                  }
                />
              </span>
            </h1>

            <HomeAdBanner format="leaderboard" placement="header" />

            <nav
              className="d-flex flex-wrap align-items-center gap-2 mb-3"
              aria-label="Browse companies by first letter"
            >
              <Link
                href={PAGE_PATH}
                prefetch={false}
                className="link-primary small fw-semibold align-self-center me-2"
                aria-current="page"
              >
                Stocks
              </Link>
              {companyLetters.map((item) => (
                <Link
                  key={item}
                  href={`/companies/${item}`}
                  prefetch={false}
                  // Same square letter tiles as /companies/[letter]
                  className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 rounded-3 shadow-sm  border text-body-secondary"
                  style={{ width: 32, height: 32 }}
                >
                  {item}
                </Link>
              ))}
            </nav>

            {/* Same filters-left / results-right layout as Market Calendar */}
            <div className="row g-3">
              {allCompanies.length ? (
                <div className="col-12 col-xl-3">
                  <CommonTableSearch
                    initialQuery={searchTerm}
                    label="Search companies"
                    placeholder="Search a stock..."
                    ariaLabel="Company filters"
                    filters={[
                      {
                        paramName: "sector",
                        title: "Sectors",
                        values: sectors,
                        options: sectorFilterOptions,
                      },
                    ]}
                  />
                </div>
              ) : null}
              <div
                className={`col-12${allCompanies.length ? " col-xl-9" : ""}`}
              >
                <div className="mb-3">
                  <div className="small text-body-secondary">
                    Search results{" "}
                    <strong className="text-body-emphasis">
                      {companies.length.toLocaleString("en-IN")}{" "}
                      {companies.length === 1 ? "Company" : "Companies"}
                    </strong>
                  </div>
                  {activeFilters.length ? (
                    <div className="d-flex flex-wrap gap-2 mt-2">
                      {activeFilters.map((item) => (
                        <Link
                          key={`${item.key}-${item.value ?? "all"}`}
                          href={getHrefWithout(
                            PAGE_PATH,
                            query,
                            item.key,
                            item.value,
                          )}
                          prefetch={false}
                          scroll={false}
                          className="btn btn-sm border rounded-pill d-inline-flex align-items-center gap-2 px-3 py-2 bg-white text-body"
                          aria-label={`Remove ${item.label} filter`}
                        >
                          <span>{item.label}</span>
                          <i
                            className="fa-solid fa-xmark text-secondary"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>

                <CompanyTable
                  companies={visibleCompanies}
                  caption="NSE and BSE listed companies"
                  emptyTitle={
                    allCompanies.length
                      ? "No companies match your search"
                      : "Company list is not available right now"
                  }
                  emptyMessage={
                    allCompanies.length
                      ? "Try a different name, code or sector."
                      : "Please try again in a few minutes."
                  }
                  pagination={pagination}
                  pageSizeOptions={PAGE_SIZES}
                  baseUrl={PAGE_PATH}
                />
              </div>
            </div>

            {visibleCompanies.length > 0 && (
              <div className="mt-4">
                <HomeAdBanner format="billboard" placement="footer" />
              </div>
            )}
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}
