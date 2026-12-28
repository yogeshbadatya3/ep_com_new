"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CommonTable } from "../../../components/CommonTable";
import { IpoTabs } from "../../../components/IpoTabs";
import { Pagination } from "../../../components/Pagination";

const IPO_PAGE_SIZES = [9];
const NOT_ANNOUNCED = "Not announced";

function ordinal(day) {
  const lastTwo = day % 100;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13
      ? "th"
      : { 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th";
  return (
    <span className="text-nowrap">
      {day}
      <sup className="ms-0">{suffix}</sup>
    </span>
  );
}

function getDateParts(value) {
  if (!value || value === NOT_ANNOUNCED) return null;
  const text = String(value).trim();
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = isoDate
    ? new Date(
        Date.UTC(
          Number(isoDate[1]),
          Number(isoDate[2]) - 1,
          Number(isoDate[3]),
        ),
      )
    : new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: Number(
      new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        timeZone: "UTC",
      }).format(date),
    ),
    month: new Intl.DateTimeFormat("en-GB", {
      month: "short",
      timeZone: "UTC",
    }).format(date),
    year: new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
  };
}

function formatIpoDateRange(openDate, closeDate) {
  const start = getDateParts(openDate);
  const end = getDateParts(closeDate);
  if (!start && !end) return NOT_ANNOUNCED;
  if (!start)
    return (
      <>
        {ordinal(end.day)} {end.month}, {end.year}
      </>
    );
  if (!end)
    return (
      <>
        {ordinal(start.day)} {start.month}, {start.year}
      </>
    );
  if (start.month === end.month && start.year === end.year) {
    return (
      <>
        {ordinal(start.day)} – {ordinal(end.day)} {end.month}, {end.year}
      </>
    );
  }
  if (start.year === end.year) {
    return (
      <>
        {ordinal(start.day)} {start.month} – {ordinal(end.day)} {end.month},{" "}
        {end.year}
      </>
    );
  }
  return (
    <>
      {ordinal(start.day)} {start.month}, {start.year} – {ordinal(end.day)}{" "}
      {end.month}, {end.year}
    </>
  );
}

function formatIpoCloseDate(closeDate) {
  const date = getDateParts(closeDate);
  return date ? (
    <>
      {ordinal(date.day)} {date.month}, {date.year}
    </>
  ) : (
    NOT_ANNOUNCED
  );
}

function getMinimumAmount(ipo) {
  const price = Number(ipo?.minOfferPrice);
  const lotSize = Number(ipo?.lotSize);
  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(lotSize) ||
    lotSize <= 0
  ) {
    return NOT_ANNOUNCED;
  }
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(price * lotSize)}`;
}

function renderMinimumAmount(ipo) {
  return (
    <>
      <span>{getMinimumAmount(ipo)}</span>
      <span className="small text-body-secondary d-block">
        Qty: {ipo?.lotSize || NOT_ANNOUNCED}
      </span>
    </>
  );
}

function getIpoPageHref(type, page = 1, perPage = 9) {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set("page", String(page));
  }

  if (perPage !== 9) {
    params.set("perPage", String(perPage));
  }

  const query = params.toString();

  return `/ipo/${type}${query ? `?${query}` : ""}`;
}

export default function IpoTable({
  data = [],
  type = "upcoming",
  pagination,
  listingBanner,
  enablePagination = true,
  showIssueTypeFilter = true,
  dateMode = "range",
}) {
  const [issueType, setIssueType] = useState("All");
  const router = useRouter();
  const label = `${type.charAt(0).toUpperCase() + type.slice(1)} IPOs`;
  const dateLabel = dateMode === "close" ? "Close Date" : "Date";
  const renderDate =
    dateMode === "close"
      ? (ipo) => formatIpoCloseDate(ipo?.closeDate)
      : (ipo) => formatIpoDateRange(ipo?.openDate, ipo?.closeDate);
  const homepageTable = dateMode === "close" && !showIssueTypeFilter;
  const filteredData =
    !showIssueTypeFilter || issueType === "All"
      ? data
      : data.filter((ipo) =>
          issueType === "SME"
            ? /sme/i.test(ipo.issueType || "")
            : !/sme/i.test(ipo.issueType || ""),
        );

  const renderIssueTypeFilter = (suffix) => (
    <div className="d-flex align-items-center gap-2 mb-1">
      <label
        className="small text-body-secondary text-nowrap"
        htmlFor={`${type}-ipo-type-filter-${suffix}`}
      >
        IPO type:
      </label>
      <select
        id={`${type}-ipo-type-filter-${suffix}`}
        className="form-select form-select-sm w-auto"
        aria-label={`Filter ${label} by issue type`}
        value={issueType}
        onChange={(event) => setIssueType(event.target.value)}
      >
        {["All", "Mainboard", "SME"].map((filter) => (
          <option key={filter} value={filter}>
            {filter}
          </option>
        ))}
      </select>
    </div>
  );

  function renderCompany(ipo) {
    if (!ipo?.companyName) {
      return "-";
    }

    const companyContent = (
      <>
        <span className="fw-semibold  primary-hover title-link">
          {ipo.companyName}
        </span>
        {!homepageTable && (
          <span className="small fw-normal text-muted d-block d-md-none">
            {ipo.offerPrice || NOT_ANNOUNCED}
          </span>
        )}
        <span className="small fw-normal text-muted d-none d-md-block">
          {ipo.issueType || NOT_ANNOUNCED}
        </span>
      </>
    );

    if (!ipo?.slug) {
      return <div className="fw-bold">{companyContent}</div>;
    }

    return (
      <Link
        href={`/ipo/${ipo.slug}`}
        className="text-decoration-none text-body fw-bold text-truncate d-block"
        style={{ maxWidth: "180px" }}
      >
        {companyContent}
      </Link>
    );
  }

  const columns = [
    {
      key: "company",
      title: "Company Name",
      headerClassName: "text-start text-nowrap py-2 px-3",
      cellClassName: "py-3 px-3 text-nowrap",
      render: renderCompany,
    },

    {
      key: "offerPrice",
      title: "Offer Price (₹)",
      headerClassName: homepageTable
        ? "text-end text-nowrap py-2 px-2"
        : "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: homepageTable
        ? "py-2 px-2 text-end text-nowrap"
        : "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      mobileWrap: true,
    },
    {
      key: "minAmount",
      title: "Min. amount (₹)",
      headerClassName: homepageTable
        ? "text-end text-nowrap py-2 px-2"
        : "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: homepageTable
        ? "py-2 px-2 text-end text-nowrap"
        : "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: renderMinimumAmount,
      mobileWrap: true,
    },
    {
      key: "dateRange",
      title: dateLabel,
      headerClassName: homepageTable
        ? "text-end text-nowrap py-2 px-2"
        : "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: homepageTable
        ? "py-2 px-2 text-end text-nowrap"
        : "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: renderDate,
      // Mobile value columns wrap so long dates and headers are not cut off
      mobileWrap: true,
    },
    {
      key: "issueSize",
      title: "Issue Size (in Cr.)",
      headerClassName: homepageTable
        ? "text-end text-nowrap py-2 px-2 pe-3"
        : "d-none d-md-table-cell text-end text-nowrap py-2 px-2 pe-3",
      cellClassName: homepageTable
        ? "py-2 px-2 pe-3 text-end text-nowrap"
        : "d-none d-md-table-cell py-2 px-2 pe-3 text-end text-nowrap",
      mobileWrap: true,
    },
  ];
  const mobileColumns = homepageTable ? columns : undefined;
  return (
    <>
      {showIssueTypeFilter && (
        <>
          <div className="sticky-top bg-body d-flex d-md-none flex-column gap-2 shadow-sm py-2 mt-2">
            <IpoTabs activeTab={type} />
            {renderIssueTypeFilter("mobile")}
          </div>
          <div className="d-none d-md-flex align-items-end justify-content-between gap-2 mt-2">
            <IpoTabs activeTab={type} />
            {renderIssueTypeFilter("desktop")}
          </div>
        </>
      )}
      {showIssueTypeFilter ? (
        <>
          {filteredData.length ? (
            <div className="row g-3 mt-1">
              {filteredData.map((ipo) => (
                <div
                  className="col-12 col-md-6 col-xl-4"
                  key={ipo.id || ipo.slug || ipo.companyName}
                >
                  <article className="h-100 border rounded-3 p-3 text-body-emphasis">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div className="min-w-0">
                        <Link
                          href={ipo.slug ? `/ipo/${ipo.slug}` : "#"}
                          className="fw-semibold text-body text-decoration-none text-truncate d-block"
                          style={{ maxWidth: 180 }}
                          title={ipo.companyName || "IPO"}
                        >
                          {ipo.companyName || "IPO"}
                        </Link>
                        <div className="small text-body-secondary mt-1">
                          {ipo.issueType || NOT_ANNOUNCED}
                        </div>
                      </div>
                      {ipo.slug ? (
                        <Link
                          href={`/ipo/${ipo.slug}`}
                          className="btn btn-sm btn-outline-primary flex-shrink-0"
                        >
                          IPO Details
                        </Link>
                      ) : null}
                    </div>
                    <div className="row g-3">
                      <div className="col-6">
                        <div className="small text-body-secondary">
                          Offer price
                        </div>
                        <div className="small fw-semibold">
                          {ipo.offerPrice || NOT_ANNOUNCED}
                        </div>
                      </div>
                      <div className="col-6 text-end">
                        <div className="small text-body-secondary">
                          Min. amount
                        </div>
                        <div className="small fw-semibold">
                          {renderMinimumAmount(ipo)}
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="small text-body-secondary">Date</div>
                        <div className="small fw-semibold">
                          {renderDate(ipo)}
                        </div>
                      </div>
                      <div className="col-6 text-end">
                        <div className="small text-body-secondary">
                          Issue size (in Cr.)
                        </div>
                        <div className="small fw-semibold">
                          {ipo.issueSize || NOT_ANNOUNCED}
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-body-secondary border rounded-3 p-4 mt-3">
              No {type} IPOs available
            </div>
          )}
          {pagination ? (
            <div className="mt-2">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                totalRecords={pagination.totalRecords}
                perPage={9}
                pageSizeOptions={[9]}
                serverPagination
                getPageHref={(page) => getIpoPageHref(type, page, 9)}
                itemLabel="IPOs"
              />
            </div>
          ) : null}
          {/* With fewer than three desktop rows the sidebar offer is already alongside the list. */}
          {listingBanner && filteredData.length > 0 && (
            <div className={filteredData.length <= 6 ? "mt-4 d-xl-none" : "mt-4"}>
              {listingBanner}
            </div>
          )}
        </>
      ) : (
        <CommonTable
          columns={columns}
          mobileColumns={mobileColumns}
          data={filteredData}
          caption={`${label}: company, offer price, minimum amount, issue size and dates`}
          emptyTitle={`No ${type} IPOs available`}
          emptyMessage="IPO data is currently unavailable. Please check again later."
          pagination={enablePagination}
          serverPagination={Boolean(pagination)}
          pageSize={pagination?.perPage ?? 25}
          pageSizeOptions={IPO_PAGE_SIZES}
          currentPage={pagination?.page}
          paginationTotalPages={pagination?.totalPages}
          paginationTotalRecords={pagination?.totalRecords}
          syncPaginationWithUrl={!pagination}
          getPageHref={
            pagination
              ? (page) => getIpoPageHref(type, page, pagination.perPage)
              : undefined
          }
          onPageSizeChange={
            pagination
              ? (perPage) => {
                  router.push(getIpoPageHref(type, 1, perPage), {
                    scroll: false,
                  });
                }
              : undefined
          }
          tableClassName="small screener-stock-table"
          containerClassName="border-0"
          containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
          itemLabel="records"
        />
      )}
    </>
  );
}
