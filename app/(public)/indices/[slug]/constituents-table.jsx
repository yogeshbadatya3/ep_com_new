"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { CommonTable } from "../../../../components/CommonTable";
import { WatchlistButton } from "../../../../components/watchlist-button";

const priceFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const integerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

function formatNumber(value, digits = 2) {
  const number = Number(value);
  const formatter = digits === 0 ? integerFormatter : priceFormatter;
  return Number.isFinite(number)
    ? formatter.format(number)
    : "—";
}

// function formatSignedNumber(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) {
//     return "—";
//   }

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
// }

function formatPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  // return `${number > 0 ? "+" : ""}${formatNumber(number)}%`;
  return `${formatNumber(Math.abs(number))}%`;
}

function getChangeClass(value) {
  const number = Number(value);

  if (number > 0) {
    return "text-success";
  }

  if (number < 0) {
    return "text-danger";
  }

  return "text-secondary";
}

function toSlug(value) {
  return String(value || "stock")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ConstituentsTable({
  rows = [],
  currentPage,
  totalPages,
  totalRecords,
  slug,
  perPage,
  indexName,
}) {
  const [sortConfig, setSortConfig] = useState(null);
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);

  const [activeFilter, setActiveFilter] = useState("all");
  const constituentRows = Array.isArray(rows) ? rows : [];
  const showWeightage = true;

  const filteredRows = useMemo(() => {
    if (activeFilter === "all") {
      return constituentRows;
    }

    return constituentRows.filter((stock) => {
      const percent = Number(stock?.percent);

      if (activeFilter === "positive") {
        return Number.isFinite(percent) && percent >= 0;
      }

      if (activeFilter === "negative") {
        return Number.isFinite(percent) && percent < 0;
      }

      return true;
    });
  }, [constituentRows, activeFilter]);

  function toggleFilter(filter) {
    setActiveFilter(filter);
  }

  function toggleSort(key) {
    setSortConfig((current) => ({
      key,

      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  function getSortIcon(key) {
    if (sortConfig?.key !== key) {
      return "↕";
    }

    return sortConfig.direction === "asc" ? "↑" : "↓";
  }

  function getSortDirection(key) {
    if (sortConfig?.key !== key) {
      return "ascending";
    }

    return sortConfig.direction === "asc" ? "descending" : "ascending";
  }

  const sortedRows = useMemo(() => {
    if (!sortConfig) {
      return filteredRows;
    }

    return [...filteredRows].sort((a, b) => {
      const first = Number(a?.[sortConfig.key]);
      const second = Number(b?.[sortConfig.key]);

      const firstValid = Number.isFinite(first);
      const secondValid = Number.isFinite(second);

      if (!firstValid && !secondValid) {
        return 0;
      }

      if (!firstValid) {
        return 1;
      }

      if (!secondValid) {
        return -1;
      }

      return sortConfig.direction === "asc" ? first - second : second - first;
    });
  }, [filteredRows, sortConfig]);

  const mobileMetrics = [
    {
      key: "cmp",
      label: "CMP",
      render: (stock) => (
        <span className="d-flex flex-column align-items-end">
          <span>{formatNumber(stock?.price)}</span>

          <span className="small">
            <span className={getChangeClass(stock?.change)}>
              {stock?.change ?? "—"}
            </span>

            <span className={`ms-1 ${getChangeClass(stock?.percent)}`}>
              ({stock?.percent ?? "—"}%)
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "high52",
      label: "52W High",
      render: (stock) => formatNumber(stock?.high52),
    },
    {
      key: "low52",
      label: "52W Low",
      render: (stock) => formatNumber(stock?.low52),
    },
    {
      key: "marketCap",
      label: "Market Cap",
      render: (stock) => formatNumber(stock?.marketCap, 0),
    },
    ...(showWeightage
      ? [
          {
            key: "weightage",
            label: "Weightage",
            render: (stock) => formatPercent(stock?.weightage),
          },
        ]
      : []),
    {
      key: "sector",
      label: "Sector",
      render: (stock) => (
        <span
          className="d-inline-block text-truncate"
          style={{ maxWidth: "120px" }}
          title={stock?.sector || "—"}
        >
          {stock?.sector || "—"}
        </span>
      ),
    },
  ];

  const mobileMetric = mobileMetrics[mobileMetricIndex] || mobileMetrics[0];
  const columns = [
    {
      key: "company",
      title: "Company",
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap",
    },
    {
      key: "mobileMetric",
      title: (
        <button
          className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
          type="button"
          aria-label={`Showing ${mobileMetric.label}. Click to show the next column.`}
          onClick={() =>
            setMobileMetricIndex((index) => (index + 1) % mobileMetrics.length)
          }
        >
          <span className="me-1" aria-hidden="true">
            ‹›
          </span>
          {mobileMetric.label}
        </button>
      ),
      headerClassName:
        "d-md-none text-end text-nowrap py-2 px-2 text-body-emphasis fw-semibold",
      cellClassName: "d-md-none py-2 px-2 text-end text-nowrap",
      render: mobileMetric.render,
    },
    {
      key: "price",
      title: "CMP",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => formatNumber(stock?.price),
    },
    {
      key: "change",
      title: (
        <button
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          type="button"
          onClick={() => toggleSort("change")}
          aria-label={`Sort Chg. ${getSortDirection("change")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("change")}
          </span>
          <span>Chg.</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => (
        <span
          className={`d-inline-flex align-items-center gap-1 fw-normal ${getChangeClass(
            stock?.change,
          )}`}
        >
          {/* {Number(stock?.change) > 0 ? (
            <span aria-hidden="true">▲</span>
          ) : Number(stock?.change) < 0 ? (
            <span aria-hidden="true">▼</span>
          ) : null} */}

          {stock?.change ?? "—"}
        </span>
      ),
    },
    {
      key: "percent",
      title: (
        <button
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          type="button"
          onClick={() => toggleSort("percent")}
          aria-label={`Sort Chg(%) ${getSortDirection("percent")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("percent")}
          </span>
          <span>Chg(%)</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => (
        <span className={` ${getChangeClass(stock?.percent)}`}>
          {stock?.percent ?? "—"}%
        </span>
      ),
    },
    {
      key: "high52",
      title: "52W High",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => formatNumber(stock?.high52),
    },
    {
      key: "low52",
      title: "52W Low",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => formatNumber(stock?.low52),
    },
    {
      key: "marketCap",
      title: "Market Cap (Cr)",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => formatNumber(stock?.marketCap, 0),
    },
    ...(showWeightage
      ? [
          {
            key: "weightage",
            title: "Weightage",
            headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
            cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
            render: (stock) => formatPercent(stock?.weightage),
          },
        ]
      : []),
    {
      key: "sector",
      title: "Sector",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => (
        <span
          className="d-inline-block text-truncate"
          style={{ maxWidth: "130px" }}
          title={stock?.sector || "—"}
        >
          {stock?.sector || "—"}
        </span>
      ),
    },
    // Same watchlist column as the Market Today and screener tables
    {
      key: "watchlist",
      title: <span className="visually-hidden">Watchlist</span>,
      headerClassName: "py-2 ps-2 pe-3",
      cellClassName: "py-2 ps-2 pe-3 text-end",
      render: (stock) => (
        <WatchlistButton
          coCode={stock?.coCode}
          name={stock?.symbol || stock?.name}
        />
      ),
    },
  ];

  const tableData = useMemo(() => {
    return sortedRows.map((stock, rowIndex) => {
      const companyName = stock?.symbol || stock?.name || "stock";

      return {
        id: stock?.id ?? `${companyName}-${stock?.coCode || rowIndex}`,

        company: (
          <Link
            className="d-flex flex-column text-decoration-none text-body text-nowrap"
            href={`/share-price/${toSlug(companyName)}`}
            prefetch={false}
          >
            <span className="fw-semibold primary-hover title-link">{stock?.symbol || "—"}</span>

            <small
              className="fw-normal text-secondary text-truncate"
              style={{ maxWidth: "180px" }}
            >
              {stock?.name || "—"}
            </small>
          </Link>
        ),

        coCode: stock?.coCode,
        symbol: stock?.symbol,
        name: stock?.name,
        weightage: stock?.weightage,
        price: stock?.price,
        change: stock?.change,
        percent: stock?.percent,
        high52: stock?.high52,
        low52: stock?.low52,
        marketCap: stock?.marketCap,
        sector: stock?.sector,
      };
    });
  }, [sortedRows]);

  return (
    <>
      {/* Section Header */}
      <div className="row align-items-center mb-3">
        {/* Left */}
        <div className="col-md-7">
          <h2 className="fs-4 fw-bold mb-1 text-body-emphasis">
            List of {indexName} Stocks
          </h2>

          <p className="small text-muted mb-0">
            Constituents and live market performance.
          </p>
        </div>

        {/* Right */}
        <div className="col-md-5 mt-3 mt-md-0">
          <div
            className="d-flex align-items-center justify-content-md-end gap-2"
            role="group"
            aria-labelledby="index-constituents-heading"
          >
            <button
              type="button"
              className={`btn btn-sm rounded-pill d-inline-flex flex-fill align-items-center justify-content-center gap-1 p-1 text-nowrap border ${
                activeFilter === "all"
                  ? "border-primary text-primary fw-semibold"
                  : "border-secondary text-body-emphasis"
              }`}
              onClick={() => toggleFilter("all")}
              aria-pressed={activeFilter === "all"}
            >
              {/* <i
                className="fa-solid fa-layer-group fa-fw me-1 text-primary"
                aria-hidden="true"
              /> */}
              All
            </button>

            <button
              type="button"
              className={`btn btn-sm rounded-pill d-inline-flex flex-fill align-items-center justify-content-center gap-1 p-1 text-nowrap border ${
                activeFilter === "positive"
                  ? "border-success text-success fw-semibold"
                  : "border-secondary text-body-emphasis"
              }`}
              onClick={() => toggleFilter("positive")}
              aria-pressed={activeFilter === "positive"}
            >
              <i
                className="fa-solid fa-caret-up fa-lg text-success"
                aria-hidden="true"
              />
              Positive
            </button>

            <button
              type="button"
              className={`btn btn-sm rounded-pill d-inline-flex flex-fill align-items-center justify-content-center gap-1 p-1 text-nowrap border ${
                activeFilter === "negative"
                  ? "border-danger text-danger fw-semibold"
                  : "border-secondary text-body-emphasis"
              }`}
              onClick={() => toggleFilter("negative")}
              aria-pressed={activeFilter === "negative"}
            >
              <i
                className="fa-solid fa-caret-down fa-lg text-danger"
                aria-hidden="true"
              />
              Negative
            </button>
          </div>
        </div>
      </div>

      <div aria-label="Index constituent stocks">
        <CommonTable
          columns={columns}
          data={tableData}
          caption="Index constituent stocks"
          emptyTitle="No Constituents Found"
          emptyMessage="No constituent stocks are available right now."
          pagination={true}
          serverPagination={true}
          currentPage={currentPage}
          paginationTotalPages={totalPages}
          paginationTotalRecords={totalRecords}
          pageSize={perPage}
          pageSizeOptions={[25, 50, 100]}
          baseUrl={`/indices/${slug}`}
          itemLabel="stocks"
          tableClassName="small screener-stock-table"
          containerClassName="border-0"
          scrollable={false}
        />
      </div>
    </>
  );
}
