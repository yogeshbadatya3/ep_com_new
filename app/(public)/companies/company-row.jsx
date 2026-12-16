"use client";

import Link from "next/link";

import { CommonTable } from "../../../components/CommonTable";

// CMOTS rejects "&" in a search path, so a symbol like M&M cannot be looked up
// by the share price page. Those companies are linked by BSE code instead.
function getSharePriceHref(company) {
  const slug =
    company.nsesymbol && !company.nsesymbol.includes("&")
      ? company.nsesymbol.toLowerCase()
      : company.bsecode;

  return slug ? `/share-price/${slug}` : null;
}

function CompanyName({ company }) {
  const href = getSharePriceHref(company);

  return href ? (
    <Link
      href={href}
      prefetch={false}
      className="fw-semibold text-decoration-none text-body-emphasis primary-hover"
    >
      {company.companyname}
    </Link>
  ) : (
    company.companyname
  );
}

// Rows use the CompanyMaster field names; /companies/[letter] maps its
// CompanySearch rows to the same shape before passing them in.
const COMPANY_COLUMNS = [
  {
    key: "companyname",
    title: "Company Name",
    cellTag: "th",
    cellClassName: "p-3 fw-normal w-50",
    render: (company) => <CompanyName company={company} />,
  },
  {
    key: "nsesymbol",
    title: "NSE Code",
    cellClassName: "p-3 text-nowrap",
    render: (company) => company.nsesymbol || "-",
  },
  {
    key: "bsecode",
    title: "BSE Code",
    cellClassName: "p-3 text-nowrap",
    render: (company) => company.bsecode || "-",
  },
  {
    key: "bsegroup",
    title: "Group",
    cellClassName: "p-3 text-nowrap",
    render: (company) => company.bsegroup || "-",
  },
  {
    key: "sectorname",
    title: "Sector",
    cellClassName: "p-3",
    mobileWrap: true,
    render: (company) => company.sectorname || "-",
  },
];

// Server-paginated company list on CommonTable, so mobile gets the same
// compact two-column view as other tables.
export function CompanyTable({
  companies,
  caption,
  emptyTitle,
  emptyMessage,
  pagination,
  pageSizeOptions,
  baseUrl,
}) {
  return (
    <CommonTable
      columns={COMPANY_COLUMNS}
      data={companies}
      caption={caption}
      emptyTitle={emptyTitle}
      emptyMessage={emptyMessage}
      containerClassName="border-0 rounded-0"
      containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
      tableClassName="small"
      pagination
      serverPagination
      currentPage={pagination.page}
      pageSize={pagination.perPage}
      pageSizeOptions={pageSizeOptions}
      paginationTotalPages={pagination.totalPages}
      paginationTotalRecords={pagination.totalRecords}
      baseUrl={baseUrl}
      itemLabel="companies"
    />
  );
}

// Still used by deferred-company-rows.jsx.
export function CompanyRow({ company }) {
  return (
    <tr>
      {COMPANY_COLUMNS.map((column) => {
        const Cell = column.cellTag === "th" ? "th" : "td";

        return (
          <Cell
            key={column.key}
            scope={column.cellTag === "th" ? "row" : undefined}
            className={column.cellClassName}
          >
            {column.render(company)}
          </Cell>
        );
      })}
    </tr>
  );
}
