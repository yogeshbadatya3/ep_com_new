"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CommonTable } from "../../../components/CommonTable";

function formatNumber(value) {
  const number = Number(value);

  return Number.isFinite(number)
    ? new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(number)
    : "—";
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

// function formatSignedNumber(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) return "—";

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
// }

// function formatPercent(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) return "—";

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}%`;
// }

function getChangeClass(value) {
  const number = Number(value);

  if (number > 0) return "text-success";
  if (number < 0) return "text-danger";

  return "text-muted";
}

function formatUpdatedAt(value) {
  if (!value) return "Update unavailable";

  const raw = String(value).trim();

  const date = new Date(
    /[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw.replace(" ", "T")}+05:30`,
  );

  if (Number.isNaN(date.getTime())) {
    return raw;
  }

  const parts = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).formatToParts(date);

  const p = parts.reduce((values, { type, value }) => {
    values[type] = value;
    return values;
  }, {});

  return `${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()}`;
}

export default function IndicesTable({
  indices = [],
  title,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState(null);
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);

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

  const visibleIndices = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return (Array.isArray(indices) ? indices : []).filter((item) => {
      if (!item) return false;

      const indexName = String(item.name || item.symbol || "").toLowerCase();

      const exchange = String(item.exchange || "").toLowerCase();
      const indexCode = String(item.indexCode || "").toLowerCase();
      const coCode = String(item.coCode || "").toLowerCase();

      const matchesSearch =
        !search ||
        indexName.includes(search) ||
        exchange.includes(search) ||
        indexCode.includes(search) ||
        coCode.includes(search);

      return matchesSearch;
    });
  }, [searchTerm, indices]);

  const sortedIndices = useMemo(() => {
    if (!sortConfig) {
      return visibleIndices;
    }

    return [...visibleIndices].sort((a, b) => {
      const first = Number(a?.[sortConfig.key]);
      const second = Number(b?.[sortConfig.key]);

      const firstValue = Number.isFinite(first) ? first : -Infinity;

      const secondValue = Number.isFinite(second) ? second : -Infinity;

      if (!Number.isFinite(first) && !Number.isFinite(second)) {
        return 0;
      }

      if (!Number.isFinite(first)) {
        return 1;
      }

      if (!Number.isFinite(second)) {
        return -1;
      }

      return sortConfig.direction === "asc"
        ? firstValue - secondValue
        : secondValue - firstValue;
    });
  }, [visibleIndices, sortConfig]);

  const mobileMetrics = [
    {
      key: "cmp",
      label: "CMP",
      render: (index) => (
        <span className="d-flex flex-column align-items-end">
          <span>{formatNumber(index?.last)}</span>

          <span className="small">
            <span className={getChangeClass(index?.change)}>
              {formatNumber(index?.change) ?? "—"}
            </span>

            <span className={`ms-1 ${getChangeClass(index?.percent)}`}>
              ({formatNumber(index?.percent) ?? "—"}%)
            </span>
          </span>
        </span>
      ),
    },
    // {
    //   key: "change",
    //   label: "Chg.",
    //   render: (index) => (
    //     <span className={getChangeClass(index?.change)}>
    //       {formatSignedNumber(index?.change)}
    //     </span>
    //   ),
    // },
    // {
    //   key: "percent",
    //   label: "Chg(%)",
    //   render: (index) => (
    //     <span className={getChangeClass(index?.percent)}>
    //       {formatPercent(index?.percent)}
    //     </span>
    //   ),
    // },
    {
      key: "high",
      label: "High",
      render: (index) => formatNumber(index?.high),
    },
    {
      key: "low",
      label: "Low",
      render: (index) => formatNumber(index?.low),
    },
    {
      key: "open",
      label: "Open",
      render: (index) => formatNumber(index?.open),
    },
    {
      key: "previousClose",
      label: "Prev. Close",
      render: (index) => formatNumber(index?.previousClose),
    },
  ];

  const mobileMetric = mobileMetrics[mobileMetricIndex];

  const columns = [
    {
      key: "index",
      cellTag: "th",
      title: "Index",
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
        "d-md-none text-end text-nowrap py-2 px-3 text-body-emphasis fw-semibold",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: mobileMetric.render,
    },
    {
      key: "last",
      title: "CMP",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.last),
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
      render: (index) => (
        <span
          className={`d-inline-flex align-items-center gap-1 fw-normal ${getChangeClass(
            index?.change,
          )}`}
        >
          {/* {Number(index?.change) > 0 ? (
            <span aria-hidden="true">▲</span>
          ) : Number(index?.change) < 0 ? (
            <span aria-hidden="true">▼</span>
          ) : null} */}

          {formatNumber(index?.change)}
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
      render: (index) => (
        <span className={`${getChangeClass(index?.percent)}`}>
          {formatNumber(index?.percent ?? "—")}%
        </span>
      ),
    },
    {
      key: "high",
      title: "High",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.high),
    },
    {
      key: "low",
      title: "Low",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.low),
    },
    {
      key: "open",
      title: "Open",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.open),
    },
    {
      key: "previousClose",
      title: "Prev. Close",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 ps-2 pe-3",
      cellClassName: "d-none d-md-table-cell py-2 ps-2 pe-3 text-end text-nowrap",
      render: (index) => formatNumber(index?.previousClose),
    },
  ];

  const tableData = useMemo(() => {
    return sortedIndices.map((index, rowIndex) => {
      const indexName = index?.name || index?.symbol || "index";

      return {
        id:
          index?.id ?? `${indexName}-${index?.exchange || "index"}-${rowIndex}`,

        index: (
          <span className="d-flex flex-column text-nowrap">
            <Link
              className="text-body text-decoration-none fw-bold text-truncate primary-hover title-link"
              style={{ maxWidth: "200px" }}
              href={`/indices/${toIndexRouteSlug(indexName)}`}
            >
              {indexName}
            </Link>

            <span className="small fw-normal text-muted">
              {formatUpdatedAt(index?.updatedAt)}
            </span>
          </span>
        ),

        last: index?.last,
        change: index?.change,
        percent: index?.percent,
        high: index?.high,
        low: index?.low,
        open: index?.open,
        previousClose: index?.previousClose,
      };
    });
  }, [sortedIndices]);

  return (
    <>
      {/* Title + Search */}
      <div className="row align-items-center justify-content-between g-3 mb-3">
        <div className="col-12 col-xl-8">{title}</div>

        {/* Search */}
        <div className="col-12 col-xl-4">
          <div className="input-group">
            <span className="input-group-text">
              <span aria-hidden="true">
                <i className="fa-solid fa-magnifying-glass" />
              </span>
            </span>

            <input
              type="search"
              className="form-control"
              placeholder="Search indices..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search indices"
            />
          </div>
        </div>
      </div>

      {/* Common Table */}
      <div aria-label="Market-indices">
        <CommonTable
          columns={columns}
          data={tableData}
          caption="Live NSE and BSE index prices"
          emptyTitle={searchTerm ? "No Indices Found" : "No Indices Available"}
          emptyMessage={
            searchTerm
              ? `No indices found for "${searchTerm}".`
              : "No indices are available right now."
          }
          pagination
          paginationResetKey={searchTerm}
          pageSize={25}
          pageSizeOptions={[25, 50, 100]}
          tableClassName="small screener-stock-table"
          containerClassName="border-0"
          itemLabel="indices"
          scrollable={false}
        />
      </div>

      {/* Search result summary */}
      {searchTerm ? (
        <div className="d-flex justify-content-end mt-2">
          <button
            type="button"
            className="btn btn-link btn-sm p-0 text-decoration-none"
            onClick={() => setSearchTerm("")}
          >
            Clear search
          </button>
        </div>
      ) : null}
    </>
  );
}
