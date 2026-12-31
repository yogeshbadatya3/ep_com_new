import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { CommonTableSearch } from "../../../../components/CommonTable";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import InfoPopover from "../../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../../lib/page-data";
import {
  companyLetters,
  resolveRoute,
  routeToSlug,
  siteUrl,
} from "../../../../lib/routes";
import { searchCompany } from "../../../../lib/services/stocks";
import { createRouteMetadata } from "../../../route-metadata";
import { CompanyTable } from "../company-row";

const PAGE_SIZES = [10, 25, 50, 100];

// ?page and ?perPage from the URL, kept within range.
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

function getSearchTerm(query = {}) {
  const value = Array.isArray(query.q) ? query.q[0] : query.q;
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

// CompanyTable uses CompanyMaster field names; only the shown fields are
// sent to the browser.
function toTableRow(company) {
  return {
    id: company.Co_Code,
    companyname: company.lname,
    nsesymbol: company.Symbol,
    bsecode: company.Sc_Code,
    bsegroup: company.Sc_Group,
    sectorname: company.sect_name,
  };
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
    [company.lname, company.Symbol, company.Sc_Code, company.sect_name].some(
      (field) => field != null && String(field).toLowerCase().includes(needle),
    ),
  );
}

function getCompanyLetterSeo(letter) {
  return {
    title: `NSE & BSE Listed Companies Starting with ${letter} | Stock Directory`,
    description: `Browse NSE and BSE listed companies starting with ${letter} by name, symbol, BSE code or sector. Open a company page for share price details.`,
  };
}

function getStructuredData(path, breadcrumbs, letter, companyCount) {
  const { title, description } = getCompanyLetterSeo(letter);
  const pageUrl = `${siteUrl}${path}`;
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const datasetId = `${pageUrl}#dataset`;

  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: title,
      description,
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
        { "@type": "Thing", name: `NSE listed companies starting with ${letter}` },
        { "@type": "Thing", name: `BSE listed companies starting with ${letter}` },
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
      name: `NSE and BSE Listed Companies Starting with ${letter}`,
      description,
      url: pageUrl,
      numberOfItems: companyCount,
      creator: {
        "@type": "Organization",
        name: "EquityPandit Media",
        url: siteUrl,
      },
      license: `${siteUrl}/terms-and-conditions`,
      spatialCoverage: "India",
      keywords: [
        `companies starting with ${letter}`,
        `NSE companies ${letter}`,
        `BSE companies ${letter}`,
        "listed companies",
        "Indian stock directory",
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
        contentUrl: pageUrl,
      },
    },
  ];
}

export async function generateMetadata({ params }) {
  const { letter } = await params;
  const normalizedLetter = letter.toUpperCase();
  const path = `/companies/${normalizedLetter}`;
  const routeMetadata = createRouteMetadata(path);
  const { title, description } = getCompanyLetterSeo(normalizedLetter);
  const pageUrl = `${siteUrl}${path}`;

  return {
    ...routeMetadata,
    title: { absolute: title },
    description,
    alternates: {
      ...routeMetadata.alternates,
      canonical: path,
    },
    openGraph: {
      ...routeMetadata.openGraph,
      title,
      description,
      url: pageUrl,
      locale: "en_IN",
    },
    twitter: {
      ...routeMetadata.twitter,
      title,
      description,
    },
  };
}

export default async function CompaniesByLetterPage({ params, searchParams }) {
  const { letter: requestedLetter } = await params;
  const query = await searchParams;
  const letter = requestedLetter.toUpperCase();
  const showBanners = letter === "H" || letter === "L";

  if (!companyLetters.includes(letter)) {
    notFound();
  }

  if (requestedLetter !== letter) {
    permanentRedirect(`/companies/${letter}`);
  }

  const allCompanies = await searchCompany(letter);
  const searchTerm = getSearchTerm(query);
  const sectorOptions = getDistinctValues(allCompanies, "sect_name");
  const sectors = getListParam(query, "sector", sectorOptions);
  const searchedCompanies = filterCompanies(allCompanies, searchTerm);
  const sectorFilterOptions = getFilterOptions(
    searchedCompanies,
    sectorOptions,
    sectors,
    "sect_name",
  );
  const companies = searchedCompanies.filter(
    (company) => !sectors.length || sectors.includes(company.sect_name),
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
  const visibleCompanies = companies
    .slice(offset, offset + pagination.perPage)
    .map(toTableRow);
  const path = `/companies/${letter}`;
  const breadcrumbs = getBreadcrumbs(path);
  const structuredData = getStructuredData(
    path,
    breadcrumbs,
    letter,
    allCompanies.length,
  );

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout">
          <div className="col-12">
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            {/* Icon sits inside the h1 so on a wrapped phone title it follows
                the last word instead of being pushed to the far edge */}
            <h1
              className="fs-3 fw-bold lh-sm mb-3 text-body-emphasis"
              // Scales down on phones so the title fits on one line; caps at
              // the fs-3 desktop size (1.75rem)
            >
              NSE & BSE Listed Companies{" "}
              <span className="text-nowrap">
                Starting with {letter}
                <InfoPopover
                  className="text-secondary fs-6 align-middle"
                  description={resolveRoute(routeToSlug(path))?.description}
                />
              </span>
            </h1>

            {showBanners && <HomeAdBanner format="leaderboard" placement="header" />}

            <nav
              className="d-flex flex-wrap align-items-center gap-2 mb-3"
              aria-label="Browse companies by first letter"
            >
              <Link
                href="/companies"
                prefetch={false}
                className="link-primary small fw-semibold align-self-center me-2"
              >
                Stocks
              </Link>
              {companyLetters.map((item) => {
                const isActive = item === letter;

                return (
                  <Link
                    key={item}
                    href={`/companies/${item}`}
                    prefetch={false}
                    // Square letter tiles; Bootstrap has no fixed-size utilities
                    className={`btn btn-sm d-inline-flex align-items-center justify-content-center p-0 rounded-3 shadow-sm ${isActive ? "btn-primary fw-bold" : "border text-body-secondary"}`}
                    style={{ width: 32, height: 32 }}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {item}
                  </Link>
                );
              })}
            </nav>

            {/* Same filters-left / results-right layout as Market Calendar */}
            <div className="row g-3">
              {allCompanies.length ? (
                <div className="col-12 col-xl-3">
                  <CommonTableSearch
                    key={letter}
                    initialQuery={searchTerm}
                    label={`Search companies starting with ${letter}`}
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
                            path,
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
                  caption={`NSE and BSE listed companies starting with ${letter}`}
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
                  baseUrl={path}
                />
              </div>
            </div>

            {showBanners && visibleCompanies.length > 0 && (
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
